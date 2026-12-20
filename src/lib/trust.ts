import "server-only";
import { db } from "./db";

export const TRUST = {
  PAGO_A_TIEMPO: 2,
  PAGO_CON_MORA: -5,
  IMPAGO: -15,
  GRUPO_COMPLETADO: 10,
};

export async function adjustTrust(userId: string | null, delta: number, reason: string, groupId?: string) {
  if (!userId) return; // participante anotado a mano: no tiene calificación de confianza
  const user = await db.user.findUnique({ where: { id: userId }, select: { trustScore: true } });
  if (!user) return;
  const next = Math.max(0, Math.min(100, user.trustScore + delta));
  await db.$transaction([
    db.user.update({ where: { id: userId }, data: { trustScore: next } }),
    db.trustEvent.create({ data: { userId, delta, reason, groupId } }),
  ]);
}
