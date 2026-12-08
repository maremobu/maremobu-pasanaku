"use server";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { createSession, destroySession, requireUser } from "@/lib/session";
import { normalizePhone } from "@/lib/format";
import { saveImage, validateImage } from "@/lib/storage";
import type { ActionState } from "@/components/form-bits";

const EXT = ["LP", "SC", "CB", "OR", "PT", "CH", "TJ", "BE", "PD"];

function safeNext(v: FormDataEntryValue | null) {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : "/panel";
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
  const e1 = validateImage(front, true) ?? validateImage(back, true);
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

  if (name.length < 3) return { error: "Escribe tu nombre completo." };
  if (!phone) return { error: "Celular inválido. Usa un número boliviano de 8 dígitos (6… o 7…)." };
  if (password.length < 6) return { error: "La contraseña debe tener al menos 6 caracteres." };
  const photoErr = validateImage(photo, true);
  if (photoErr) return { error: `Foto: ${photoErr}` };
  if (await db.user.findUnique({ where: { phone } })) return { error: "Ese celular ya tiene una cuenta. Ingresa con tu contraseña." };

  const ci = await readCi(form, "ci");
  if ("error" in ci) return { error: ci.error };

  const user = await db.user.create({
    data: {
      name, phone, email,
      passwordHash: await bcrypt.hash(password, 10),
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
  const user = phone ? await db.user.findUnique({ where: { phone } }) : null;
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return { error: "Celular o contraseña incorrectos." };
  }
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
  if (name.length < 3) return { error: "Escribe tu nombre completo." };
  const photoErr = validateImage(photo, false);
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
  revalidatePath("/", "layout");
  return { ok: ci.data ? "Perfil guardado. Tu CI quedó pendiente de verificación." : "Perfil guardado." };
}
