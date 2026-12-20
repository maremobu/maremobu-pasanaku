import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { fileUrl } from "@/lib/storage";
import { memberName, memberPhoto } from "@/lib/members";

/** Estado del sorteo para la ruleta en vivo (se consulta cada ~1,5 s). */
export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const group = await db.group.findUnique({
    where: { id },
    include: { memberships: { include: { user: { select: { name: true, photoKey: true } } } } },
  });
  if (!group) return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  const isMember = group.memberships.some((m) => m.userId === user.id);
  if (!isMember && user.role !== "ADMIN") return NextResponse.json({ error: "Sin acceso" }, { status: 403 });

  const last = await db.drawEvent.findFirst({ where: { groupId: id }, orderBy: { createdAt: "desc" } });
  return NextResponse.json(
    {
      status: group.status,
      slots: group.slots,
      members: group.memberships.map((m) => ({
        id: m.id, name: memberName(m), photo: fileUrl(memberPhoto(m)), turnNumber: m.turnNumber, reserved: m.reserved,
      })),
      lastEvent: last && {
        id: last.id, turnNumber: last.turnNumber, membershipId: last.membershipId,
        candidates: last.candidates as string[], randomValue: last.randomValue, at: last.createdAt,
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
