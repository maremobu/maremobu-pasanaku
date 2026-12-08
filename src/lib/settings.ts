import "server-only";
import { db } from "./db";

export const SUBSCRIPTION_USD = 2;
export const TRIAL_DAYS = 30;

export async function getSetting(key: string, fallback: string) {
  const row = await db.appSetting.findUnique({ where: { key } });
  return row?.value ?? fallback;
}

export async function setSetting(key: string, value: string) {
  await db.appSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
}

/** Tipo de cambio USD→Bs que fija el administrador. */
export async function exchangeRate() {
  return Number(await getSetting("tipo_cambio", "12.09"));
}

export function subscriptionState(user: { trialEndsAt: Date | null; paidUntil: Date | null }) {
  const now = Date.now();
  const paid = user.paidUntil && user.paidUntil.getTime() > now;
  const trial = user.trialEndsAt && user.trialEndsAt.getTime() > now;
  const until = [user.paidUntil, user.trialEndsAt]
    .filter((d): d is Date => !!d)
    .sort((a, b) => b.getTime() - a.getTime())[0];
  return {
    active: !!(paid || trial || !user.trialEndsAt),
    neverStarted: !user.trialEndsAt,
    onTrial: !paid && !!trial,
    until: until ?? null,
  };
}
