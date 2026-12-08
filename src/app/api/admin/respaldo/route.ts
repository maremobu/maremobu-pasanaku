import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

/** Respaldo completo de los datos (solo administrador). No incluye contraseñas ni enlaces de recuperación. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return NextResponse.json({ error: "Sin acceso" }, { status: 403 });
  const [usuarios, grupos, invitaciones, participantes, rondas, cuotas, sorteo, confianza, suscripciones, ajustes] = await Promise.all([
    db.user.findMany({ omit: { passwordHash: true }, orderBy: { createdAt: "asc" } }),
    db.group.findMany({ orderBy: { createdAt: "asc" } }),
    db.invitation.findMany({ omit: { token: true }, orderBy: { createdAt: "asc" } }),
    db.membership.findMany({ orderBy: [{ groupId: "asc" }, { turnNumber: "asc" }] }),
    db.round.findMany({ orderBy: [{ groupId: "asc" }, { number: "asc" }] }),
    db.contribution.findMany({ orderBy: { roundId: "asc" } }),
    db.drawEvent.findMany({ orderBy: { createdAt: "asc" } }),
    db.trustEvent.findMany({ orderBy: { createdAt: "asc" } }),
    db.subscriptionPayment.findMany({ orderBy: { createdAt: "asc" } }),
    db.appSetting.findMany(),
  ]);
  const body = JSON.stringify({
    generado: new Date().toISOString(),
    tablas: { usuarios, grupos, invitaciones, participantes, rondas, cuotas, sorteo, confianza, suscripciones, ajustes },
  });
  return new NextResponse(body, { headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
}
