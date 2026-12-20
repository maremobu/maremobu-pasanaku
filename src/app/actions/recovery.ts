"use server";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { createSession, requireAdmin, requireUser } from "@/lib/session";
import { normalizePhone } from "@/lib/format";
import { createResetToken, findValidReset, recentResetCount } from "@/lib/reset";
import { emailConfigured, sendEmail, escapeHtml } from "@/lib/email";
import { clientIp, isLimited, recordAttempt, MIN, TOO_MANY } from "@/lib/ratelimit";
import { baseUrl } from "@/lib/url";
import type { ActionState } from "@/components/form-bits";

const GENERIC = "Si los datos corresponden a una cuenta con correo registrado, te enviamos un enlace. Revisa tu bandeja de entrada y la carpeta de spam. El enlace dura 1 hora.";

export async function requestReset(_: ActionState, form: FormData): Promise<ActionState> {
  const raw = String(form.get("identifier") ?? "").trim();
  if (!raw) return { error: "Escribe tu celular o tu correo." };
  const ipKey = `reset:${await clientIp()}`;
  if (await isLimited(ipKey, 20, 60 * MIN)) return { error: TOO_MANY };
  await recordAttempt(ipKey);
  if (!emailConfigured()) {
    return { error: "La recuperación por correo aún no está activa. Pide al administrador o a tu organizador un enlace de recuperación por WhatsApp." };
  }
  const phone = normalizePhone(raw);
  const user = phone
    ? await db.user.findUnique({ where: { phone } })
    : await db.user.findFirst({ where: { email: { equals: raw, mode: "insensitive" } } });

  if (user?.email && (await recentResetCount(user.id)) < 3) {
    const token = await createResetToken(user.id);
    const link = `${await baseUrl()}/restablecer/${token}`;
    await sendEmail(
      user.email,
      "Recupera tu cuenta de MAREMOBU Pasanaku",
      `<div style="font-family:Arial,sans-serif;max-width:480px">
        <h2 style="color:#d93636">MAREMOBU PASANAKU BOLIVIA</h2>
        <p>Hola ${escapeHtml(user.name.split(" ")[0]!)}, recibimos un pedido para cambiar tu contraseña.</p>
        <p><a href="${link}" style="display:inline-block;background:#d93636;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:bold">Crear contraseña nueva</a></p>
        <p style="color:#64748b;font-size:13px">El enlace sirve una sola vez y vence en 1 hora. Si no fuiste tú, ignora este correo.</p>
      </div>`,
    );
  }
  return { ok: GENERIC };
}

export async function resetPassword(_: ActionState, form: FormData): Promise<ActionState> {
  const token = String(form.get("token") ?? "");
  const password = String(form.get("password") ?? "");
  const confirm = String(form.get("confirm") ?? "");
  if (password.length < 8) return { error: "La contraseña debe tener al menos 8 caracteres." };
  if (password !== confirm) return { error: "Las dos contraseñas no coinciden." };
  const reset = await findValidReset(token);
  if (!reset) return { error: "El enlace venció o ya fue usado. Pide uno nuevo." };
  await db.$transaction([
    db.user.update({ where: { id: reset.userId }, data: { passwordHash: await bcrypt.hash(password, 10), sessionVersion: { increment: 1 } } }),
    db.passwordReset.updateMany({ where: { userId: reset.userId, usedAt: null }, data: { usedAt: new Date() } }),
  ]);
  await createSession(reset.userId);
  redirect("/panel");
}

export async function changePassword(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const current = String(form.get("current") ?? "");
  const password = String(form.get("password") ?? "");
  const key = `chpass:${user.id}`;
  if (await isLimited(key, 6, 15 * MIN)) return { error: TOO_MANY };
  if (!(await bcrypt.compare(current, user.passwordHash))) {
    await recordAttempt(key);
    return { error: "La contraseña actual no es correcta." };
  }
  if (password.length < 8) return { error: "La nueva contraseña debe tener al menos 8 caracteres." };
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(password, 10), sessionVersion: { increment: 1 } } });
  await createSession(user.id); // esta sesión sigue; las de otros dispositivos se cierran
  return { ok: "Contraseña cambiada." };
}

/** El administrador genera un enlace de recuperación para enviarlo por WhatsApp. */
export async function adminCreateReset(_: ActionState, form: FormData): Promise<ActionState & { link?: string; phone?: string; name?: string }> {
  const admin = await requireAdmin();
  const phone = normalizePhone(String(form.get("phone") ?? ""));
  if (!phone) return { error: "Celular inválido." };
  const user = await db.user.findUnique({ where: { phone } });
  if (!user) return { error: "No hay una cuenta con ese celular." };
  const token = await createResetToken(user.id, admin.id);
  revalidatePath("/admin");
  return { ok: `Enlace creado para ${user.name}. Vence en 1 hora.`, link: `${await baseUrl()}/restablecer/${token}`, phone: user.phone, name: user.name };
}
