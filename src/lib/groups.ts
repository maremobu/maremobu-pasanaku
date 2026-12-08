import "server-only";
import { notFound } from "next/navigation";
import { db } from "./db";
import { requireUser } from "./session";
import { subscriptionState } from "./settings";

export const groupInclude = {
  organizer: true,
  memberships: { include: { user: true }, orderBy: [{ turnNumber: "asc" as const }, { joinedAt: "asc" as const }] },
};

/** Carga un grupo verificando que el usuario sea miembro, organizador o admin. */
export async function getGroupAccess(groupId: string) {
  const user = await requireUser();
  const group = await db.group.findUnique({ where: { id: groupId }, include: groupInclude });
  if (!group) notFound();
  const me = group.memberships.find((m) => m.userId === user.id) ?? null;
  const isOrganizer = group.organizerId === user.id;
  const isAdmin = user.role === "ADMIN";
  if (!me && !isOrganizer && !isAdmin) notFound();
  const sub = subscriptionState(group.organizer);
  return { user, group, me, isOrganizer, isAdmin, organizerActive: sub.active };
}

export type GroupAccess = Awaited<ReturnType<typeof getGroupAccess>>;

/** Para acciones del organizador: exige ser organizador (o admin) y suscripción vigente. */
export async function requireOrganizer(groupId: string) {
  const access = await getGroupAccess(groupId);
  if (!access.isOrganizer && !access.isAdmin) throw new Error("Solo el organizador puede hacer esto.");
  if (!access.organizerActive && !access.isAdmin) {
    throw new Error("La suscripción del organizador venció. Renuévala para seguir administrando el grupo.");
  }
  return access;
}

export function potAmount(group: { contributionAmount: { toString(): string }; slots: number }) {
  // Quien cobra no paga su propia cuota: recibe la cuota de los demás.
  return Number(group.contributionAmount.toString()) * (group.slots - 1);
}
