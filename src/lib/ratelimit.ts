import "server-only";
import { headers } from "next/headers";
import { db } from "./db";

/** IP del visitante (Cloudflare la envía en cf-connecting-ip). */
export async function clientIp() {
  const h = await headers();
  return h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
}

/**
 * Límite de intentos: devuelve true si la clave ya alcanzó `max` intentos en la ventana.
 * Frena ataques de fuerza bruta (adivinar contraseñas, códigos o enviar correos en masa).
 */
export async function isLimited(key: string, max: number, windowMs: number) {
  const since = new Date(Date.now() - windowMs);
  return (await db.authAttempt.count({ where: { key, createdAt: { gt: since } } })) >= max;
}

export async function recordAttempt(key: string) {
  await db.authAttempt.create({ data: { key } });
  // Limpieza ocasional de registros viejos
  if (Math.random() < 0.02) await db.authAttempt.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 2 * 86_400_000) } } });
}

export async function clearAttempts(key: string) {
  await db.authAttempt.deleteMany({ where: { key } });
}

export const MIN = 60_000;
export const TOO_MANY = "Demasiados intentos. Por seguridad, espera unos minutos y vuelve a intentar.";
