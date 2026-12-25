"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin, requireUser } from "@/lib/session";
import { saveImage, validateImage } from "@/lib/storage";
import { exchangeRate, setSetting, SUBSCRIPTION_USD } from "@/lib/settings";
import type { ActionState } from "@/components/form-bits";
import type { PaymentMethod } from "@/generated/prisma/enums";

export async function reportSubscriptionPayment(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const months = Number(form.get("months") || 1);
  const method = String(form.get("method")) as PaymentMethod;
  if (![1, 3, 6, 12].includes(months)) return { error: "Elige 1, 3, 6 o 12 meses." };
  if (!["QR", "EFECTIVO"].includes(method)) return { error: "Elige el medio de pago." };
  const file = form.get("receipt") as File | null;
  const e = await validateImage(file, method === "QR");
  if (e) return { error: `Comprobante: ${e}` };
  if (await db.subscriptionPayment.count({ where: { userId: user.id, status: "REPORTADO" } })) {
    return { error: "Ya tienes un pago en revisión." };
  }
  const rate = await exchangeRate();
  await db.subscriptionPayment.create({
    data: {
      userId: user.id, months, method,
      amountUsd: SUBSCRIPTION_USD * months,
      amountBs: Math.round(SUBSCRIPTION_USD * months * rate * 100) / 100,
      ...(file && file.size > 0 ? { receiptKey: await saveImage("suscripciones", file) } : {}),
    },
  });
  revalidatePath("/suscripcion");
  return { ok: "Pago reportado. Se activará cuando MAREMOBU lo confirme." };
}

export async function reviewSubscriptionPayment(form: FormData) {
  await requireAdmin();
  const p = await db.subscriptionPayment.findUniqueOrThrow({ where: { id: String(form.get("id")) }, include: { user: true } });
  if (p.status !== "REPORTADO") return;
  const approve = form.get("decision") === "aprobar";
  if (approve) {
    const now = new Date();
    const from = [p.user.paidUntil, p.user.trialEndsAt, now].filter((d): d is Date => !!d).sort((a, b) => b.getTime() - a.getTime())[0]!;
    const until = new Date(from);
    until.setUTCMonth(until.getUTCMonth() + p.months);
    await db.user.update({ where: { id: p.userId }, data: { paidUntil: until, trialEndsAt: p.user.trialEndsAt ?? now } });
  }
  await db.subscriptionPayment.update({ where: { id: p.id }, data: { status: approve ? "CONFIRMADO" : "RECHAZADO", reviewedAt: new Date() } });
  revalidatePath("/admin");
}

export async function saveSettings(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const rate = Number(form.get("rate"));
  if (!(rate > 0)) return { error: "Tipo de cambio inválido." };
  await setSetting("tipo_cambio", String(rate));
  const payTo = String(form.get("payTo") ?? "").trim();
  await setSetting("datos_pago", payTo);
  const supportWa = String(form.get("supportWa") ?? "").replace(/[^\d]/g, "");
  const supportEmail = String(form.get("supportEmail") ?? "").trim();
  if (supportWa) {
    if (supportWa.length < 8 || supportWa.length > 15) return { error: "WhatsApp de soporte inválido." };
    await setSetting("soporte_whatsapp", supportWa);
  }
  if (supportEmail) {
    if (supportEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(supportEmail)) return { error: "Correo de soporte inválido." };
    await setSetting("soporte_correo", supportEmail);
  }
  const qr = form.get("qr") as File | null;
  if (qr && qr.size > 0) {
    const e = await validateImage(qr, true);
    if (e) return { error: e };
    await setSetting("qr_plataforma", await saveImage("plataforma", qr));
  }
  revalidatePath("/", "layout");
  return { ok: "Configuración guardada." };
}

export async function adminVerifyCi(form: FormData) {
  const admin = await requireAdmin();
  const approve = form.get("decision") === "aprobar";
  await db.user.update({
    where: { id: String(form.get("userId")) },
    data: { ciStatus: approve ? "VERIFICADO" : "RECHAZADO", ciReviewedAt: new Date(), ciReviewedBy: admin.id },
  });
  revalidatePath("/admin");
}
