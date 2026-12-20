import { getGroupAccess, potAmount } from "@/lib/groups";
import { db } from "@/lib/db";
import { bs } from "@/lib/format";
import { CalendarView } from "./calendar-lazy";
import { memberFirstName } from "@/lib/members";

export const metadata = { title: "Calendario" };

export default async function CalendarPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { group, me } = await getGroupAccess(id);
  const rounds = await db.round.findMany({ where: { groupId: id }, orderBy: { number: "asc" }, include: { recipient: { include: { user: true } } } });
  if (rounds.length === 0) return <div className="card text-sm text-slate-600">El calendario aparece cuando el pasanaku inicia.</div>;
  const events = rounds.map((r) => ({
    id: r.id,
    title: `#${r.number} ${memberFirstName(r.recipient)}${r.recipientId === me?.id ? " (tú)" : ""}`,
    start: r.dueAt.toISOString(),
    url: `/grupos/${id}/rondas/${r.number}`,
    color: r.status === "ENTREGADA" ? "#94a3b8" : r.recipientId === me?.id ? "#059669" : r.status === "EN_CURSO" ? "#d93636" : "#111111",
  }));
  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm">
          <p className="font-semibold">Recordatorios en tu celular</p>
          <p className="text-slate-600">Agrega todas las fechas a tu calendario con aviso 1 día y 1 hora antes de cada pago.</p>
        </div>
        <a href={`/api/grupos/${id}/calendario`} className="btn-primary">📅 Agregar a mi calendario</a>
      </div>
      <div className="flex flex-wrap gap-3 text-xs">
        <span className="flex items-center gap-1"><i className="h-3 w-3 rounded-full bg-brand-600" /> En curso</span>
        <span className="flex items-center gap-1"><i className="h-3 w-3 rounded-full bg-neutral-900" /> Próxima</span>
        <span className="flex items-center gap-1"><i className="h-3 w-3 rounded-full bg-emerald-600" /> Tu cobro</span>
        <span className="flex items-center gap-1"><i className="h-3 w-3 rounded-full bg-slate-400" /> Entregada</span>
        <span className="text-slate-500">Cada fecha es el límite de pago · pozo {bs(potAmount(group))}</span>
      </div>
      <div className="card"><CalendarView events={events} initialDate={(rounds.find((r) => r.status !== "ENTREGADA") ?? rounds[0]!).dueAt.toISOString()} /></div>
    </div>
  );
}
