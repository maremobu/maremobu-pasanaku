import "server-only";
import { db } from "./db";
import { randomToken } from "./codes";

const TTL_MS = 60 * 60 * 1000; // 1 hora

export async function sha256(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Crea un enlace de un solo uso. Devuelve el token en claro (solo se guarda su hash). */
export async function createResetToken(userId: string, createdBy?: string) {
  const token = randomToken();
  await db.passwordReset.create({
    data: { userId, tokenHash: await sha256(token), expiresAt: new Date(Date.now() + TTL_MS), createdBy },
  });
  return token;
}

export async function findValidReset(token: string) {
  if (!/^[a-f0-9]{36}$/.test(token)) return null;
  const r = await db.passwordReset.findUnique({ where: { tokenHash: await sha256(token) }, include: { user: true } });
  if (!r || r.usedAt || r.expiresAt.getTime() < Date.now()) return null;
  return r;
}

export async function recentResetCount(userId: string) {
  return db.passwordReset.count({ where: { userId, createdAt: { gt: new Date(Date.now() - TTL_MS) } } });
}
