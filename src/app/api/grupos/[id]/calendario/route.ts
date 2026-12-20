import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { bs } from "@/lib/format";
import { memberName } from "@/lib/members";

const esc = (s: string) => s.replace(/[\\,;]/g, (m) => `\\${m}`).replace(/\n/g, "\\n");
const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** Archivo .ics con todas las rondas y alarmas, para importar en el calendario del celular. */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const user = await getCurrentUser();
  if (!user) return new Response("No autenticado", { status: 401 });
  const group = await db.group.findUnique({
    where: { id },
    include: { memberships: true, rounds: { orderBy: { number: "asc" }, include: { recipient: { include: { user: true } } } } },
  });
  const me = group?.memberships.find((m) => m.userId === user.id);
  if (!group || (!me && user.role !== "ADMIN")) return new Response("Sin acceso", { status: 403 });
  const origin = new URL(req.url).origin;

  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//MAREMOBU//Pasanaku//ES", "CALSCALE:GREGORIAN", `X-WR-CALNAME:${esc(`Pasanaku ${group.name}`)}`];
  for (const r of group.rounds) {
    const mine = r.recipientId === me?.id;
    const summary = mine ? `🎉 Cobras tu pasanaku (${group.name})` : `Pagar ${bs(group.contributionAmount)} · pasanaku ${group.name}`;
    const desc = `Ronda ${r.number}. Cobra ${memberName(r.recipient)}. ${origin}/grupos/${id}/rondas/${r.number}`;
    lines.push(
      "BEGIN:VEVENT", `UID:${r.id}@maremobu-pasanaku`, `DTSTAMP:${stamp(new Date())}`,
      `DTSTART:${stamp(r.dueAt)}`, `DTEND:${stamp(new Date(r.dueAt.getTime() + 30 * 60_000))}`,
      `SUMMARY:${esc(summary)}`, `DESCRIPTION:${esc(desc)}`,
      "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", `DESCRIPTION:${esc(summary)}`, "END:VALARM",
      "BEGIN:VALARM", "TRIGGER:-PT1H", "ACTION:DISPLAY", `DESCRIPTION:${esc(summary)}`, "END:VALARM",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return new Response(lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="pasanaku-${group.joinCode}.ics"`,
    },
  });
}
