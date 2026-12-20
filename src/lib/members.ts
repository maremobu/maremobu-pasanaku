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
