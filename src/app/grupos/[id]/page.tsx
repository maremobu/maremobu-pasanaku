import Link from "next/link";
import { getGroupAccess, potAmount } from "@/lib/groups";
import { db } from "@/lib/db";
import { baseUrl } from "@/lib/url";
import { bs, duracion, fecha } from "@/lib/format";
import { waLink } from "@/lib/whatsapp";
import { Avatar } from "@/components/avatar";
import { fileUrl } from "@/lib/storage";
import { closeRegistration, leaveGroup } from "@/app/actions/groups";
import { memberName, memberPhoto, pendingCiMembers } from "@/lib/members";

export default async function GroupHome({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { group, me, isOrganizer } = await getGroupAccess(id);
  const url = await baseUrl();
  const ciPend = pendingCiMembers(group);
  const current = await db.round.findFirst({
    where: { groupId: id, status: "EN_CURSO" },
    include: { recipient: { include: { user: true } }, contributions: true },
  });
  const myPending = me && current
    ? current.contributions.find((c) => c.membershipId === me.id && c.status !== "CONFIRMADO")
    : null;
  const joinLink = `${url}/unirse?codigo=${group.joinCode}`;
  const full = group.memberships.length >= group.slots;

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {group.description && <div className="card md:col-span-2 text-sm text-slate-700 whitespace-pre-line">{group.description}</div>}

      {group.status === "INSCRIPCION" && (
        <section className="card space-y-3">
          <h2 className="h2">Inscripción: {group.memberships.length}/{group.slots}</h2>
          <div className="h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full bg-brand-500" style={{ width: `${(group.memberships.length / group.slots) * 100}%` }} /></div>
          {group.joinMode !== "INVITACION" && (
            <div className="space-y-2">
              <p className="text-sm">Código del grupo:</p>
              <p className="rounded-xl bg-slate-100 py-3 text-center font-mono text-3xl font-bold tracking-[0.3em]">{group.joinCode}</p>
              <a className="btn-whatsapp w-full" target="_blank" href={waLink(`¡Únete a mi pasanaku "${group.name}"! Cuota ${bs(group.contributionAmount)}. Regístrate con tu foto aquí: ${joinLink} (código ${group.joinCode})`)}>Compartir por WhatsApp</a>
            </div>
          )}
          {isOrganizer && <Link href={`/grupos/${id}/participantes`} className="btn-secondary w-full">Anotar participantes a mano{group.joinMode !== "CODIGO" ? " o invitar" : ""}</Link>}
          {isOrganizer && ciPend.length > 0 && (
            <p className="rounded-xl bg-yellow-50 p-3 text-sm text-yellow-900">
              Este grupo exige CI. Para cerrar la inscripción revisa primero el CI de: <strong>{ciPend.map(memberName).join(", ")}</strong>{" "}
              (<Link href={`/grupos/${id}/participantes`} className="underline">ir a Participantes</Link>).
            </p>
          )}
          {isOrganizer && (
            <form action={closeRegistration} className="space-y-1">
              <input type="hidden" name="groupId" value={id} />
              <button className="btn-primary w-full" disabled={ciPend.length > 0}>Cerrar inscripción e ir al sorteo</button>
              {!full && <p className="hint">Si cierras ahora, los turnos se ajustan a {group.memberships.length} participantes.</p>}
            </form>
          )}
          {!isOrganizer && me && (
            <form action={leaveGroup}><input type="hidden" name="groupId" value={id} /><button className="text-xs text-slate-500 underline">Salir del grupo</button></form>
          )}
        </section>
      )}

      {group.status === "SORTEO" && (
        <section className="card space-y-3">
          <h2 className="h2">¡Hora del sorteo!</h2>
          <p className="text-sm text-slate-600">{isOrganizer ? "Reserva los números que ya están acordados y gira la ruleta para el resto." : "Mira la ruleta en vivo cuando el organizador la gire."}</p>
          <Link href={`/grupos/${id}/sorteo`} className="btn-gold w-full">Ir a la ruleta 🎡</Link>
        </section>
      )}

      {current && (
        <section className="card space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Ronda {current.number} de {group.slots}</p>
          <div className="flex items-center gap-3">
            <Avatar src={fileUrl(memberPhoto(current.recipient))} name={memberName(current.recipient)} size={56} />
            <div>
              <p className="text-sm text-slate-500">Cobra</p>
              <p className="text-lg font-bold">{memberName(current.recipient)}</p>
              <p className="text-sm">{bs(potAmount(group))}</p>
            </div>
          </div>
          <p className="text-sm">Pagar hasta: <strong>{fecha(current.dueAt)}</strong></p>
          <p className="text-sm text-slate-600">Pagos confirmados: {current.contributions.filter((c) => c.status === "CONFIRMADO").length}/{current.contributions.length}</p>
          {myPending && <p className="badge bg-yellow-100 text-yellow-800">Tu cuota está {myPending.status === "REPORTADO" ? "reportada, falta confirmar" : "pendiente"}</p>}
          <Link href={`/grupos/${id}/rondas/${current.number}`} className="btn-primary w-full">{isOrganizer ? "Gestionar ronda" : myPending ? "Pagar mi cuota" : "Ver ronda"}</Link>
        </section>
      )}

      {group.status === "FINALIZADO" && <section className="card text-center"><p className="text-3xl">🎉</p><h2 className="h2">Pasanaku completado</h2><p className="text-sm text-slate-600">Todos recibieron su turno.</p></section>}

      <section className="card space-y-2 text-sm">
        <h2 className="h2">Reglas del grupo</h2>
        <p>Cuota: <strong>{bs(group.contributionAmount)}</strong> por ronda</p>
        <p>Quien cobra recibe: <strong>{bs(potAmount(group))}</strong></p>
        <p>Multa por mora: <strong>{bs(group.lateFeeAmount)}</strong> después de {duracion(group.graceValue, group.graceUnit)} de tolerancia</p>
        <p>Ingreso: {group.joinMode === "AMBOS" ? "código o invitación" : group.joinMode === "CODIGO" ? "solo código" : "solo invitación"}{group.requireCi ? " · CI exigido" : ""}{group.minTrustScore ? ` · confianza mínima ${group.minTrustScore}` : ""}</p>
        {group.startAt && <p>Primer pago: {fecha(group.startAt)}</p>}
        {me?.turnNumber && <p>Tu turno: <strong>#{me.turnNumber}</strong></p>}
        {isOrganizer && <Link href={`/grupos/${id}/editar`} className="inline-block pt-2 text-sm font-semibold text-brand-700 underline">✍️ Editar o eliminar el grupo</Link>}
      </section>
    </div>
  );
}
