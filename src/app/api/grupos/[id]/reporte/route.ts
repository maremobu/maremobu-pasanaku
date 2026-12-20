import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { memberName, memberPhone } from "@/lib/members";

/** Datos para los reportes PDF/Excel. El organizador ve todo; el participante, el resumen y su propio estado de cuenta. */
export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const group = await db.group.findUnique({
    where: { id },
    include: {
      organizer: true,
      memberships: { include: { user: true }, orderBy: { turnNumber: "asc" } },
      rounds: {
        orderBy: { number: "asc" },
        include: { recipient: { include: { user: true } }, contributions: { include: { membership: { include: { user: true } } } } },
      },
    },
  });
  if (!group) return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  const me = group.memberships.find((m) => m.userId === user.id);
  const full = group.organizerId === user.id || user.role === "ADMIN";
  if (!me && !full) return NextResponse.json({ error: "Sin acceso" }, { status: 403 });

  return NextResponse.json({
    generatedAt: new Date().toISOString(),
    full,
    me: me ? { id: me.id, name: user.name } : null,
    group: {
      name: group.name, organizer: group.organizer.name, amount: Number(group.contributionAmount),
      slots: group.slots, lateFee: Number(group.lateFeeAmount), status: group.status,
      frequency: { value: group.frequencyValue, unit: group.frequencyUnit },
    },
    members: group.memberships.map((m) => ({
      id: m.id, name: memberName(m), turn: m.turnNumber, trust: full && m.user ? m.user.trustScore : undefined,
      phone: full ? memberPhone(m) : undefined,
    })),
    rounds: group.rounds.map((r) => ({
      number: r.number, dueAt: r.dueAt, status: r.status, recipient: memberName(r.recipient),
      deliveredAt: r.deliveredAt, deliveryMethod: r.deliveryMethod,
      contributions: r.contributions
        .filter((c) => full || c.membershipId === me?.id)
        .map((c) => ({
          membershipId: c.membershipId, name: memberName(c.membership), amount: Number(c.amount),
          lateFee: Number(c.lateFee), status: c.status, method: c.method, reportedAt: c.reportedAt,
          confirmedAt: c.confirmedAt, unpaid: c.note === "IMPAGO",
        })),
      confirmedCount: r.contributions.filter((c) => c.status === "CONFIRMADO").length,
      totalCount: r.contributions.length,
    })),
  });
}
