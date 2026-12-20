"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getGroupAccess, requireOrganizer } from "@/lib/groups";
import { saveImage, validateImage } from "@/lib/storage";
import { graceMs } from "@/lib/schedule";
import { adjustTrust, TRUST } from "@/lib/trust";
import type { ActionState } from "@/components/form-bits";
import type { PaymentMethod } from "@/generated/prisma/enums";

const err = (e: unknown): ActionState => ({ error: e instanceof Error ? e.message : "Ocurrió un error." });
const refresh = (id: string) => revalidatePath(`/grupos/${id}`, "layout");

async function loadRound(roundId: string) {
  const round = await db.round.findUnique({ where: { id: roundId }, include: { recipient: true } });
  if (!round) throw new Error("Ronda no encontrada.");
  return round;
}

/** Quien cobra (o el organizador) sube el QR donde recibirá los pagos. */
export async function uploadRecipientQr(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const round = await loadRound(String(form.get("roundId")));
    const { me, isOrganizer, group } = await getGroupAccess(round.groupId);
    if (me?.id !== round.recipientId && !isOrganizer) return { error: "Solo quien cobra en esta ronda puede subir su QR." };
    if (group.status !== "ACTIVO" || round.status === "ENTREGADA") return { error: "Esta ronda ya está cerrada." };
    const file = form.get("qr") as File | null;
    const e = await validateImage(file, true);
    if (e) return { error: e };
    await db.round.update({ where: { id: round.id }, data: { recipientQrKey: await saveImage("qr", file!) } });
    refresh(round.groupId);
    return { ok: "QR guardado. Ya todos pueden verlo para pagarte." };
  } catch (e) {
    return err(e);
  }
}

/** El participante reporta que pagó (QR con comprobante o efectivo). */
export async function reportPayment(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const round = await loadRound(String(form.get("roundId")));
    const { me, group } = await getGroupAccess(round.groupId);
    if (group.status !== "ACTIVO") return { error: "El grupo no está activo." };
    if (!me) return { error: "No eres participante de este grupo." };
    const c = await db.contribution.findUnique({ where: { roundId_membershipId: { roundId: round.id, membershipId: me.id } } });
    if (!c) return { error: "No tienes cuota en esta ronda (eres quien cobra)." };
    if (c.status === "CONFIRMADO") return { error: "Tu pago ya fue confirmado." };
    const method = String(form.get("method")) as PaymentMethod;
    if (!["EFECTIVO", "QR"].includes(method)) return { error: "Elige el medio de pago." };
    const file = form.get("receipt") as File | null;
    const e = await validateImage(file, method === "QR");
    if (e) return { error: method === "QR" ? `Comprobante: ${e}` : e };
    await db.contribution.update({
      where: { id: c.id },
      data: {
        method, status: "REPORTADO", reportedAt: new Date(),
        note: String(form.get("note") ?? "").trim().slice(0, 300) || null,
        ...(file && file.size > 0 ? { receiptKey: await saveImage("comprobantes", file) } : {}),
      },
    });
    refresh(round.groupId);
    return { ok: "Pago reportado. El organizador lo confirmará." };
  } catch (e) {
    return err(e);
  }
}

/** El organizador confirma un pago (o registra uno en efectivo directamente). Calcula mora y confianza. */
export async function confirmPayment(form: FormData) {
  const c = await db.contribution.findUniqueOrThrow({
    where: { id: String(form.get("contributionId")) },
    include: { round: { include: { group: true } }, membership: true },
  });
  await requireOrganizer(c.round.groupId);
  if (c.status === "CONFIRMADO") return;
  const g = c.round.group;
  const paidAt = c.reportedAt ?? new Date();
  const late = paidAt.getTime() > c.round.dueAt.getTime() + graceMs(g.graceValue, g.graceUnit);
  const method = (String(form.get("method") || "") as PaymentMethod) || c.method || "EFECTIVO";
  await db.contribution.update({
    where: { id: c.id },
    data: {
      status: "CONFIRMADO", confirmedAt: new Date(), reportedAt: paidAt, method,
      lateFee: late ? g.lateFeeAmount : 0,
    },
  });
  await adjustTrust(
    c.membership.userId,
    late ? TRUST.PAGO_CON_MORA : TRUST.PAGO_A_TIEMPO,
    late ? `Pago con mora · ${g.name} ronda ${c.round.number}` : `Pago puntual · ${g.name} ronda ${c.round.number}`,
    g.id,
  );
  refresh(g.id);
}

export async function rejectPayment(form: FormData) {
  const c = await db.contribution.findUniqueOrThrow({ where: { id: String(form.get("contributionId")) }, include: { round: true } });
  await requireOrganizer(c.round.groupId);
  if (c.status !== "REPORTADO") return;
  await db.contribution.update({ where: { id: c.id }, data: { status: "RECHAZADO", reportedAt: null } });
  refresh(c.round.groupId);
}

/** Marca impago (una sola vez por cuota): baja la confianza. */
export async function markUnpaid(form: FormData) {
  const c = await db.contribution.findUniqueOrThrow({
    where: { id: String(form.get("contributionId")) },
    include: { round: { include: { group: true } }, membership: true },
  });
  await requireOrganizer(c.round.groupId);
  if (c.status === "CONFIRMADO" || c.note === "IMPAGO") return;
  if (c.round.dueAt.getTime() > Date.now()) throw new Error("Aún no venció el plazo de pago.");
  await db.contribution.update({ where: { id: c.id }, data: { note: "IMPAGO" } });
  await adjustTrust(c.membership.userId, TRUST.IMPAGO, `Impago · ${c.round.group.name} ronda ${c.round.number}`, c.round.groupId);
  refresh(c.round.groupId);
}

/** El organizador registra que entregó el pozo a quien le tocaba. */
export async function markDelivered(form: FormData) {
  const round = await loadRound(String(form.get("roundId")));
  const { group } = await requireOrganizer(round.groupId);
  if (round.status === "ENTREGADA") return;
  const method = (String(form.get("method") || "EFECTIVO") as PaymentMethod);
  await db.$transaction(async (tx) => {
    await tx.round.update({ where: { id: round.id }, data: { status: "ENTREGADA", deliveredAt: new Date(), deliveryMethod: method } });
    const next = await tx.round.findFirst({ where: { groupId: group.id, status: "PENDIENTE" }, orderBy: { number: "asc" } });
    if (next) await tx.round.update({ where: { id: next.id }, data: { status: "EN_CURSO" } });
  });
  const remaining = await db.round.count({ where: { groupId: group.id, status: { not: "ENTREGADA" } } });
  if (remaining === 0) {
    await db.group.update({ where: { id: group.id }, data: { status: "FINALIZADO" } });
    for (const m of group.memberships) {
      if (!m.userId) continue;
      const impagos = await db.contribution.count({ where: { membershipId: m.id, note: "IMPAGO", status: { not: "CONFIRMADO" } } });
      if (impagos === 0) await adjustTrust(m.userId, TRUST.GRUPO_COMPLETADO, `Pasanaku completado · ${group.name}`, group.id);
    }
  }
  refresh(group.id);
}
