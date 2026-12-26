"use server";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { createSession, destroySession, requireUser } from "@/lib/session";
import { normalizePhone } from "@/lib/format";
import { saveImage, validateImage } from "@/lib/storage";
import type { ActionState } from "@/components/form-bits";
import { cookies } from "next/headers";
import { SOURCE_COOKIE, sanitizeSource } from "@/lib/source";
import { clientIp, clearAttempts, isLimited, recordAttempt, MIN, TOO_MANY } from "@/lib/ratelimit";

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

const EXT = ["LP", "SC", "CB", "OR", "PT", "CH", "TJ", "BE", "PD"];

function safeNext(v: FormDataEntryValue | null) {
  const s = typeof v === "string" ? v : "";
  // Solo rutas internas: evita redirigir a otros sitios ("//sitio" o "/\\sitio")
  return /^\/(?![\/\\])[^\s]*$/.test(s) ? s : "/panel";
}

/** Lee y valida los datos de CI (opcionales). Devuelve error o datos. */
async function readCi(form: FormData, folder: string) {
  const ciNumber = String(form.get("ciNumber") ?? "").trim();
  const ciExtension = String(form.get("ciExtension") ?? "").trim();
  const front = form.get("ciFront") as File | null;
  const back = form.get("ciBack") as File | null;
  const hasAny = ciNumber || (front && front.size > 0) || (back && back.size > 0);
  if (!hasAny) return { data: null };
  if (!/^\d{5,10}(-\w{1,3})?$/.test(ciNumber)) return { error: "Número de CI inválido." };
  if (ciExtension && !EXT.includes(ciExtension)) return { error: "Extensión de CI inválida." };
  const e1 = (await validateImage(front, true)) ?? (await validateImage(back, true));
  if (e1) return { error: `CI: ${e1} Adjunta anverso y reverso.` };
  return {
    data: {
      ciNumber,
      ciExtension: ciExtension || null,
      ciFrontKey: await saveImage(folder, front!),
      ciBackKey: await saveImage(folder, back!),
      ciStatus: "PENDIENTE" as const,
      ciReviewedAt: null,
      ciReviewedBy: null,
    },
  };
}

export async function register(_: ActionState, form: FormData): Promise<ActionState> {
  const name = String(form.get("name") ?? "").trim();
  const phone = normalizePhone(String(form.get("phone") ?? ""));
  const password = String(form.get("password") ?? "");
  const email = String(form.get("email") ?? "").trim() || null;
  const photo = form.get("photo") as File | null;

  if (name.length < 3 || name.length > 80) return { error: "Escribe tu nombre completo." };
  if (email && (email.length > 254 || !EMAIL_RE.test(email))) return { error: "El correo no es válido." };
  const regKey = `register:${await clientIp()}`;
  if (await isLimited(regKey, 30, 60 * MIN)) return { error: TOO_MANY };
  await recordAttempt(regKey);
  if (!phone) return { error: "Celular inválido. Usa un número boliviano de 8 dígitos (5…, 6… o 7…)." };
  if (password.length < 8) return { error: "La contraseña debe tener al menos 8 caracteres." };
  const photoErr = await validateImage(photo, true);
  if (photoErr) return { error: `Foto: ${photoErr}` };
  if (await db.user.findUnique({ where: { phone } })) return { error: "Ese celular ya tiene una cuenta. Ingresa con tu contraseña." };

  const ci = await readCi(form, "ci");
  if ("error" in ci) return { error: ci.error };

  const user = await db.user.create({
    data: {
      name, phone, email,
      passwordHash: await bcrypt.hash(password, 10),
      signupSource: sanitizeSource((await cookies()).get(SOURCE_COOKIE)?.value) ?? "directo",
      photoKey: await saveImage("fotos", photo!),
      ...(ci.data ?? {}),
    },
  });
  await createSession(user.id);
  redirect(safeNext(form.get("next")));
}

export async function login(_: ActionState, form: FormData): Promise<ActionState> {
  const phone = normalizePhone(String(form.get("phone") ?? ""));
  const password = String(form.get("password") ?? "");
  const phoneKey = `login:${phone ?? "x"}`;
  const ipKey = `login-ip:${await clientIp()}`;
  if ((await isLimited(phoneKey, 8, 15 * MIN)) || (await isLimited(ipKey, 60, 15 * MIN))) return { error: TOO_MANY };
  const user = phone ? await db.user.findUnique({ where: { phone } }) : null;
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    await Promise.all([recordAttempt(phoneKey), recordAttempt(ipKey)]);
    return { error: "Celular o contraseña incorrectos." };
  }
  await clearAttempts(phoneKey);
  await createSession(user.id);
  redirect(safeNext(form.get("next")));
}

export async function logout() {
  await destroySession();
  redirect("/");
}

export async function updateProfile(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim() || null;
  const photo = form.get("photo") as File | null;
  if (name.length < 3 || name.length > 80) return { error: "Escribe tu nombre completo." };
  if (email && (email.length > 254 || !EMAIL_RE.test(email))) return { error: "El correo no es válido." };
  const photoErr = await validateImage(photo, false);
  if (photoErr) return { error: `Foto: ${photoErr}` };

  const ci = user.ciStatus === "VERIFICADO" ? { data: null } : await readCi(form, "ci");
  if ("error" in ci) return { error: ci.error };

  await db.user.update({
    where: { id: user.id },
    data: {
      name, email,
      ...(photo && photo.size > 0 ? { photoKey: await saveImage("fotos", photo) } : {}),
      ...(ci.data ?? {}),
    },
  });
  if (ci.data) {
    // CI nuevo: las revisiones hechas por organizadores ya no valen; deben volver a revisarlo.
    await db.membership.updateMany({
      where: { userId: user.id, ciGroupStatus: { not: null }, group: { status: { in: ["INSCRIPCION", "SORTEO"] } } },
      data: { ciGroupStatus: null, ciGroupReviewedAt: null },
    });
  }
  revalidatePath("/", "layout");
  return { ok: ci.data ? "Perfil guardado. Tu CI quedó pendiente de verificación." : "Perfil guardado." };
}
