/**
 * Un participante puede tener cuenta (user) o haber sido anotado a mano por el organizador
 * (guestName / guestPhone, sin cuenta). Estas funciones dan sus datos en ambos casos.
 */
type MemberLike = {
  userId?: string | null;
  user?: { name: string; phone?: string; photoKey?: string | null } | null;
  guestName?: string | null;
  guestPhone?: string | null;
};

export const memberName = (m: MemberLike) => m.user?.name ?? m.guestName ?? "Participante";
export const memberFirstName = (m: MemberLike) => memberName(m).split(" ")[0]!;
export const memberPhone = (m: MemberLike) => m.user?.phone ?? m.guestPhone ?? null;
export const memberPhoto = (m: MemberLike) => m.user?.photoKey ?? null;
export const isGuest = (m: MemberLike) => !m.userId && !m.user;

type CiMember = MemberLike & {
  isOrganizer?: boolean;
  ciGroupStatus?: string | null;
  user?: (MemberLike["user"] & { ciStatus?: string }) | null;
};

/** CI válido para ESTE grupo: verificado por el administrador (global) o por el organizador del grupo. */
export const ciOkInGroup = (m: CiMember) =>
  m.user?.ciStatus === "VERIFICADO" || m.ciGroupStatus === "VERIFICADO";

/**
 * Participantes con cuenta cuyo CI falta revisar en un grupo que exige CI.
 * El organizador y los anotados a mano (sin cuenta, los avala el propio organizador) no cuentan.
 */
export const pendingCiMembers = <T extends CiMember>(group: { requireCi: boolean; memberships: T[] }) =>
  group.requireCi ? group.memberships.filter((m) => m.user && !m.isOrganizer && !ciOkInGroup(m)) : [];

export const pendingCiError = (list: CiMember[]) =>
  `Este grupo exige CI verificado. Falta revisar el CI de: ${list.map(memberName).join(", ")}. Hazlo en Participantes (o quítalos del grupo).`;
