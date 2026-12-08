"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getGroupAccess, requireOrganizer } from "@/lib/groups";
import { randomCode, randomToken, fairIndex } from "@/lib/codes";
import { parseBoliviaDateTime } from "@/lib/format";
import { addPeriods } from "@/lib/schedule";
import { subscriptionState, TRIAL_DAYS } from "@/lib/settings";
import type { ActionState } from "@/components/form-bits";
import type { FrequencyUnit, JoinMode } from "@/generated/prisma/enums";

const UNITS: FrequencyUnit[] = ["MINUTOS", "HORAS", "DIAS", "SEMANAS", "MESES"];
const MODES: JoinMode[] = ["CODIGO", "INVITACION", "AMBOS"];

const err = (e: unknown): ActionState => ({ error: e instanceof Error ? e.message : "Ocurrió un error." });
const refresh = (id: string) => revalidatePath(`/grupos/${id}`, "layout");

async function uniqueJoinCode() {
  for (let i = 0; i < 10; i++) {
    const code = randomCode(6);
    if (!(await db.group.findUnique({ where: { joinCode: code } }))) return code;
  }
  throw new Error("No se pudo generar el código. Intenta de nuevo.");
}

export async function createGroup(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const sub = subscriptionState(user);
  if (!sub.active) return { error: "Tu suscripción venció. Renueva por USD 2 al mes para crear grupos." };

  const name = String(form.get("name") ?? "").trim();
  const description = String(form.get("description") ?? "").trim() || null;
  const amount = Number(form.get("contributionAmount"));
  const slots = Number(form.get("slots"));
  const frequencyValue = Number(form.get("frequencyValue"));
  const frequencyUnit = String(form.get("frequencyUnit")) as FrequencyUnit;
  const lateFee = Number(form.get("lateFeeAmount") || 0);
  const graceValue = Number(form.get("graceValue") || 0);
  const graceUnit = String(form.get("graceUnit") || "HORAS") as FrequencyUnit;
  const joinMode = String(form.get("joinMode")) as JoinMode;
  const requireCi = form.get("requireCi") === "on";
  const minTrustScore = Number(form.get("minTrustScore") || 0);
  const startAt = parseBoliviaDateTime(String(form.get("startAt") ?? ""));

  if (name.length < 3) return { error: "Ponle un nombre al grupo." };
  if (!(amount > 0)) return { error: "La cuota debe ser mayor a 0 Bs." };
  if (!Number.isInteger(slots) || slots < 2 || slots > 100) return { error: "El grupo debe tener entre 2 y 100 participantes." };
  if (!Number.isInteger(frequencyValue) || frequencyValue < 1) return { error: "La frecuencia debe ser un número entero mayor a 0." };
  if (!UNITS.includes(frequencyUnit) || !UNITS.includes(graceUnit)) return { error: "Unidad de tiempo inválida." };
  if (!(lateFee >= 0) || !(graceValue >= 0)) return { error: "La multa y la tolerancia no pueden ser negativas." };
  if (!MODES.includes(joinMode)) return { error: "Elige cómo ingresan los participantes." };
  if (!(minTrustScore >= 0 && minTrustScore <= 100)) return { error: "La confianza mínima va de 0 a 100." };

  if (sub.neverStarted) {
    await db.user.update({ where: { id: user.id }, data: { trialEndsAt: new Date(Date.now() + TRIAL_DAYS * 86_400_000) } });
  }

  const group = await db.group.create({
    data: {
      name, description, organizerId: user.id,
      contributionAmount: amount, slots, frequencyValue, frequencyUnit,
      lateFeeAmount: lateFee, graceValue, graceUnit, joinMode, requireCi, minTrustScore,
      startAt, joinCode: await uniqueJoinCode(),
      memberships: { create: { userId: user.id, isOrganizer: true, turnNumber: 1, reserved: true } },
    },
  });
  redirect(`/grupos/${group.id}`);
}

/** Valida si el usuario puede entrar al grupo. */
async function checkCanJoin(groupId: string, userId: string) {
  const [group, user] = await Promise.all([
    db.group.findUnique({ where: { id: groupId }, include: { _count: { select: { memberships: true } } } }),
    db.user.findUniqueOrThrow({ where: { id: userId } }),
  ]);
  if (!group) throw new Error("El grupo no existe.");
  if (await db.membership.findUnique({ where: { groupId_userId: { groupId, userId } } })) return { group, already: true };
  if (group.status !== "INSCRIPCION") throw new Error("Este grupo ya cerró sus inscripciones.");
  if (group._count.memberships >= group.slots) throw new Error("El grupo ya está completo.");
  if (!user.photoKey) throw new Error("Debes subir tu foto en tu perfil antes de unirte.");
  if (group.requireCi && user.ciStatus !== "VERIFICADO") {
    throw new Error("Este grupo exige CI verificado. Sube tu CI en tu perfil y espera la verificación.");
  }
  if (user.trustScore < group.minTrustScore) {
    throw new Error(`Este grupo pide una confianza mínima de ${group.minTrustScore}. La tuya es ${user.trustScore}.`);
  }
  return { group, already: false };
}

export async function joinByCode(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const code = String(form.get("code") ?? "").trim().toUpperCase();
  const group = await db.group.findUnique({ where: { joinCode: code } });
  if (!group) return { error: "Código no encontrado." };
  if (group.joinMode === "INVITACION") return { error: "Este grupo solo acepta participantes por invitación personal." };
  try {
    const { already } = await checkCanJoin(group.id, user.id);
    if (!already) await db.membership.create({ data: { groupId: group.id, userId: user.id } });
  } catch (e) {
    return err(e);
  }
  redirect(`/grupos/${group.id}`);
}

export async function joinByInvitation(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const token = String(form.get("token") ?? "");
  const inv = await db.invitation.findUnique({ where: { token }, include: { group: true } });
  if (!inv || inv.usedAt) return { error: "La invitación no es válida o ya fue usada." };
  if (inv.group.joinMode === "CODIGO") return { error: "Este grupo usa código de ingreso, no invitaciones." };
  try {
    const { already } = await checkCanJoin(inv.groupId, user.id);
    if (!already) {
      await db.$transaction([
        db.membership.create({ data: { groupId: inv.groupId, userId: user.id } }),
        db.invitation.update({ where: { id: inv.id }, data: { usedAt: new Date(), usedById: user.id } }),
      ]);
    }
  } catch (e) {
    return err(e);
  }
  redirect(`/grupos/${inv.groupId}`);
}

export async function createInvitation(_: ActionState, form: FormData): Promise<ActionState> {
  const groupId = String(form.get("groupId"));
  try {
    const { group } = await requireOrganizer(groupId);
    if (group.joinMode === "CODIGO") return { error: "El grupo está configurado solo con código." };
    const label = String(form.get("label") ?? "").trim() || null;
    await db.invitation.create({ data: { groupId, token: randomToken(), label } });
    refresh(groupId);
    return { ok: "Invitación creada. Envíala por WhatsApp." };
  } catch (e) {
    return err(e);
  }
}

export async function revokeInvitation(form: FormData) {
  const id = String(form.get("id"));
  const inv = await db.invitation.findUniqueOrThrow({ where: { id } });
  await requireOrganizer(inv.groupId);
  if (!inv.usedAt) await db.invitation.delete({ where: { id } });
  refresh(inv.groupId);
}

export async function removeMember(form: FormData) {
  const id = String(form.get("membershipId"));
  const m = await db.membership.findUniqueOrThrow({ where: { id }, include: { group: true } });
  await requireOrganizer(m.groupId);
  if (m.isOrganizer) throw new Error("No puedes quitar al organizador.");
  if (!["INSCRIPCION", "SORTEO"].includes(m.group.status)) throw new Error("Ya no se pueden quitar participantes.");
  await db.membership.delete({ where: { id } });
  refresh(m.groupId);
}

export async function leaveGroup(form: FormData) {
  const groupId = String(form.get("groupId"));
  const { me, group } = await getGroupAccess(groupId);
  if (!me || me.isOrganizer || group.status !== "INSCRIPCION") return;
  await db.membership.delete({ where: { id: me.id } });
  redirect("/panel");
}

export async function verifyCi(form: FormData) {
  const userId = String(form.get("userId"));
  const groupId = String(form.get("groupId"));
  const approve = form.get("decision") === "aprobar";
  const { user: reviewer } = await requireOrganizer(groupId);
  const target = await db.membership.findUnique({ where: { groupId_userId: { groupId, userId } } });
  if (!target) throw new Error("Esa persona no está en tu grupo.");
  await db.user.update({
    where: { id: userId },
    data: { ciStatus: approve ? "VERIFICADO" : "RECHAZADO", ciReviewedAt: new Date(), ciReviewedBy: reviewer.id },
  });
  refresh(groupId);
}

export async function closeRegistration(form: FormData) {
  const groupId = String(form.get("groupId"));
  const { group } = await requireOrganizer(groupId);
  if (group.status !== "INSCRIPCION") return;
  const n = group.memberships.length;
  if (n < 2) throw new Error("Se necesitan al menos 2 participantes.");
  // Si hay menos inscritos que cupos, los cupos se ajustan a los inscritos.
  await db.group.update({ where: { id: groupId }, data: { status: "SORTEO", slots: n } });
  // Liberar reservas que excedan el nuevo número de cupos
  await db.membership.updateMany({ where: { groupId, turnNumber: { gt: n } }, data: { turnNumber: null, reserved: false } });
  refresh(groupId);
}

export async function reopenRegistration(form: FormData) {
  const groupId = String(form.get("groupId"));
  const { group } = await requireOrganizer(groupId);
  if (group.status !== "SORTEO" || (await db.drawEvent.count({ where: { groupId } })) > 0) return;
  await db.group.update({ where: { id: groupId }, data: { status: "INSCRIPCION" } });
  refresh(groupId);
}

/** Reserva (o libera) un número de turno para un participante antes del sorteo. */
export async function reserveTurn(_: ActionState, form: FormData): Promise<ActionState> {
  const groupId = String(form.get("groupId"));
  const membershipId = String(form.get("membershipId"));
  const raw = String(form.get("turnNumber") ?? "");
  try {
    const { group } = await requireOrganizer(groupId);
    if (!["INSCRIPCION", "SORTEO"].includes(group.status)) return { error: "El sorteo ya terminó." };
    const m = group.memberships.find((x) => x.id === membershipId);
    if (!m) return { error: "Participante no encontrado." };
    if (m.turnNumber && !m.reserved) return { error: "Ese turno salió en la ruleta y no se puede cambiar." };
    if (raw === "") {
      await db.membership.update({ where: { id: m.id }, data: { turnNumber: null, reserved: false } });
    } else {
      const turn = Number(raw);
      if (!Number.isInteger(turn) || turn < 1 || turn > group.slots) return { error: `El turno debe estar entre 1 y ${group.slots}.` };
      const taken = group.memberships.find((x) => x.turnNumber === turn && x.id !== m.id);
      if (taken) return { error: `El número ${turn} ya es de ${taken.user.name}.` };
      await db.membership.update({ where: { id: m.id }, data: { turnNumber: turn, reserved: true } });
    }
    refresh(groupId);
    return { ok: "Reserva guardada." };
  } catch (e) {
    return err(e);
  }
}

/** Gira la ruleta: sortea el siguiente número libre entre quienes aún no tienen turno. */
export async function spinRoulette(groupId: string): Promise<ActionState> {
  try {
    const { group } = await requireOrganizer(groupId);
    if (group.status !== "SORTEO") return { error: "Primero cierra las inscripciones." };
    const used = new Set(group.memberships.map((m) => m.turnNumber).filter((t): t is number => t !== null));
    const nextTurn = Array.from({ length: group.slots }, (_, i) => i + 1).find((t) => !used.has(t));
    const candidates = group.memberships.filter((m) => m.turnNumber === null);
    if (!nextTurn || candidates.length === 0) return { error: "Ya no quedan números por sortear." };
    const { index, hex } = fairIndex(candidates.length);
    const winner = candidates[index]!;
    await db.$transaction([
      db.membership.update({ where: { id: winner.id }, data: { turnNumber: nextTurn, reserved: false } }),
      db.drawEvent.create({
        data: { groupId, turnNumber: nextTurn, membershipId: winner.id, candidates: candidates.map((c) => c.id), randomValue: hex },
      }),
    ]);
    refresh(groupId);
    return { ok: `Turno ${nextTurn}: ${winner.user.name}` };
  } catch (e) {
    return err(e);
  }
}

/** Reinicia el sorteo (borra lo sorteado, mantiene las reservas). */
export async function resetDraw(form: FormData) {
  const groupId = String(form.get("groupId"));
  const { group } = await requireOrganizer(groupId);
  if (group.status !== "SORTEO") return;
  await db.$transaction([
    db.membership.updateMany({ where: { groupId, reserved: false }, data: { turnNumber: null } }),
    db.drawEvent.deleteMany({ where: { groupId } }),
  ]);
  refresh(groupId);
}

/** Genera las rondas y arranca el pasanaku. */
export async function startPasanaku(_: ActionState, form: FormData): Promise<ActionState> {
  const groupId = String(form.get("groupId"));
  try {
    const { group } = await requireOrganizer(groupId);
    if (group.status !== "SORTEO") return { error: "El grupo no está en etapa de sorteo." };
    const startAt = parseBoliviaDateTime(String(form.get("startAt") ?? "")) ?? group.startAt;
    if (!startAt) return { error: "Indica la fecha y hora del primer pago." };
    const members = group.memberships;
    if (members.some((m) => m.turnNumber === null) || members.length !== group.slots) {
      return { error: "Todos los participantes deben tener número de turno." };
    }
    const amount = group.contributionAmount;
    await db.$transaction(async (tx) => {
      for (const m of [...members].sort((a, b) => a.turnNumber! - b.turnNumber!)) {
        const n = m.turnNumber!;
        await tx.round.create({
          data: {
            groupId, number: n, recipientId: m.id,
            dueAt: addPeriods(startAt, group.frequencyValue, group.frequencyUnit, n - 1),
            status: n === 1 ? "EN_CURSO" : "PENDIENTE",
            contributions: {
              create: members.filter((x) => x.id !== m.id).map((x) => ({ membershipId: x.id, amount })),
            },
          },
        });
      }
      await tx.group.update({ where: { id: groupId }, data: { status: "ACTIVO", startAt } });
    });
  } catch (e) {
    return err(e);
  }
  redirect(`/grupos/${groupId}`);
}

export async function cancelGroup(form: FormData) {
  const groupId = String(form.get("groupId"));
  const { group } = await requireOrganizer(groupId);
  if (!["INSCRIPCION", "SORTEO"].includes(group.status)) throw new Error("Un pasanaku en curso no se puede cancelar.");
  await db.group.update({ where: { id: groupId }, data: { status: "CANCELADO" } });
  redirect("/panel");
}
