import Link from "next/link";
import { requireUser } from "@/lib/session";
import { db } from "@/lib/db";
import { bs, fecha, periodo } from "@/lib/format";
import { subscriptionState } from "@/lib/settings";
import { GroupStatusBadge } from "@/components/status-badge";
import { TrustBadge } from "@/components/trust-badge";
import { memberName } from "@/lib/members";

export const metadata = { title: "Mis grupos" };

export default async function Panel({ searchParams }: { searchParams: Promise<{ eliminado?: string }> }) {
  const { eliminado } = await searchParams;
  const user = await requireUser();
  const memberships = await db.membership.findMany({
    where: { userId: user.id, group: { status: { not: "CANCELADO" } } },
    include: {
      group: { include: { _count: { select: { memberships: true } }, rounds: { where: { status: "EN_CURSO" }, include: { recipient: { include: { user: true } } } } } },
      contributions: { where: { status: { in: ["PENDIENTE", "RECHAZADO"] }, round: { status: "EN_CURSO" } }, include: { round: true } },
    },
    orderBy: { joinedAt: "desc" },
  });
  const sub = subscriptionState(user);
  const organizes = memberships.some((m) => m.isOrganizer);

  return (
    <div className="space-y-6">
      {eliminado && <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">El grupo fue eliminado.</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="h1">Hola, {user.name.split(" ")[0]}</h1>
          <div className="mt-1"><TrustBadge score={user.trustScore} /></div>
        </div>
        <div className="flex gap-2">
          <Link href="/unirse" className="btn-secondary">Unirme con código</Link>
          <Link href="/grupos/nuevo" className="btn-primary">+ Crear pasanaku</Link>
        </div>
      </div>

      {!user.photoKey && <div className="card border-gold-400 bg-yellow-50 text-sm">Sube tu foto en <Link href="/perfil" className="font-semibold underline">tu perfil</Link> para poder unirte a grupos.</div>}

      {(organizes || !sub.neverStarted) && (
        <div className={`card flex flex-wrap items-center justify-between gap-2 text-sm ${sub.active ? "" : "border-alert-600 bg-red-50"}`}>
          <span>
            {sub.active
              ? sub.onTrial ? `Mes gratis de organizador hasta el ${fecha(sub.until!, false)}.` : `Suscripción de organizador vigente hasta el ${fecha(sub.until!, false)}.`
              : "Tu suscripción de organizador venció: no puedes administrar tus grupos."}
          </span>
          <Link href="/suscripcion" className="font-semibold text-brand-700">Ver suscripción →</Link>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {memberships.map(({ group: g, isOrganizer, turnNumber, contributions }) => {
          const current = g.rounds[0];
          return (
            <Link key={g.id} href={`/grupos/${g.id}`} className="card block space-y-2 hover:border-brand-500">
              <div className="flex items-start justify-between gap-2">
                <h2 className="h2">{g.name}</h2>
                <GroupStatusBadge status={g.status} />
              </div>
              <p className="text-sm text-slate-600">{bs(g.contributionAmount)} {periodo(g.frequencyValue, g.frequencyUnit)} · {g._count.memberships}/{g.slots} participantes</p>
              <p className="text-xs text-slate-500">{isOrganizer ? "Eres organizador" : "Participante"}{turnNumber ? ` · tu turno: ${turnNumber}` : ""}</p>
              {current && <p className="text-sm">Ronda {current.number}: cobra <strong>{memberName(current.recipient)}</strong> · vence {fecha(current.dueAt)}</p>}
              {contributions.length > 0 && <p className="badge bg-yellow-100 text-yellow-800">Tienes una cuota pendiente</p>}
            </Link>
          );
        })}
        {memberships.length === 0 && (
          <div className="card col-span-full text-center text-sm text-slate-600">
            Aún no tienes grupos. Crea tu pasanaku o únete con el código que te dio el organizador.
          </div>
        )}
      </div>
    </div>
  );
}
