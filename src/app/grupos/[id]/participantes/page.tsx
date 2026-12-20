import { getGroupAccess } from "@/lib/groups";
import { db } from "@/lib/db";
import { baseUrl } from "@/lib/url";
import { fileUrl } from "@/lib/storage";
import { bs, fecha, periodo, telefonoVisible } from "@/lib/format";
import { addPeriods } from "@/lib/schedule";
import { waLink } from "@/lib/whatsapp";
import { isGuest, memberFirstName, memberName, memberPhone, memberPhoto, pendingCiMembers } from "@/lib/members";
import { Avatar } from "@/components/avatar";
import { TrustBadge } from "@/components/trust-badge";
import { removeMember, verifyCi, revokeInvitation } from "@/app/actions/groups";
import { InvitationCreator } from "./invitation-creator";
import { GuestAdder, GuestEditor } from "./guest-forms";

const CI_BADGE = {
  SIN_CI: ["Sin CI", "bg-slate-100 text-slate-600"],
  PENDIENTE: ["CI por verificar", "bg-yellow-100 text-yellow-800"],
  VERIFICADO: ["CI verificado ✔", "bg-emerald-100 text-emerald-800"],
  RECHAZADO: ["CI rechazado", "bg-red-100 text-red-700"],
} as const;

/** Estado del CI visto desde este grupo: global (administrador) o revisado por el organizador. */
function CiBadge({ m }: { m: { ciGroupStatus: string | null; user: { ciStatus: keyof typeof CI_BADGE } | null } }) {
  if (!m.user) return null;
  if (m.user.ciStatus === "VERIFICADO") return <span className={`badge ${CI_BADGE.VERIFICADO[1]}`}>CI verificado por MAREMOBU ✔</span>;
  if (m.ciGroupStatus === "VERIFICADO") return <span className={`badge ${CI_BADGE.VERIFICADO[1]}`}>CI revisado por el organizador ✔</span>;
  if (m.ciGroupStatus === "RECHAZADO") return <span className={`badge ${CI_BADGE.RECHAZADO[1]}`}>CI rechazado en este grupo</span>;
  return <span className={`badge ${CI_BADGE[m.user.ciStatus][1]}`}>{CI_BADGE[m.user.ciStatus][0]}</span>;
}

export default async function Members({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { group, isOrganizer, isAdmin } = await getGroupAccess(id);
  const canManage = isOrganizer || isAdmin;
  const editable = ["INSCRIPCION", "SORTEO"].includes(group.status);
  const invitations = canManage ? await db.invitation.findMany({ where: { groupId: id }, orderBy: { createdAt: "desc" } }) : [];
  const url = await baseUrl();
  const free = group.slots - group.memberships.length;
  const guests = group.memberships.filter(isGuest).length;

  /** Mensaje predefinido para cada participante, según la etapa del grupo. */
  const infoMsg = (m: (typeof group.memberships)[number]) => {
    const base = `Hola ${memberFirstName(m)} 👋 Te escribo por el pasanaku "${group.name}": cuota de ${bs(group.contributionAmount)} ${periodo(group.frequencyValue, group.frequencyUnit)}.`;
    if (!m.turnNumber) return `${base} Ya estás anotado(a). Te aviso tu número de turno después del sorteo.`;
    const cobro = group.startAt ? ` Te toca cobrar el ${fecha(addPeriods(group.startAt, group.frequencyValue, group.frequencyUnit, m.turnNumber - 1))}.` : "";
    const inicio = group.startAt ? ` El primer pago es el ${fecha(group.startAt)}.` : "";
    return `${base} Tu turno es el #${m.turnNumber}.${cobro}${inicio}`;
  };

  const ciPend = canManage && editable ? pendingCiMembers(group) : [];

  return (
    <div className="space-y-6">
      {ciPend.length > 0 && (
        <p className="rounded-xl bg-yellow-50 p-3 text-sm text-yellow-900">
          Este grupo exige CI. Antes del sorteo revisa el CI de: <strong>{ciPend.map(memberName).join(", ")}</strong>.
          Tu revisión vale solo para este grupo.
        </p>
      )}
      {canManage && group.status === "INSCRIPCION" && (
        <section className="card space-y-3">
          <h2 className="h2">Anotar participantes a mano</h2>
          <p className="text-sm text-slate-600">
            Para quienes no usarán la app: los anotas tú y entran al sorteo igual que los demás.
            No ven el grupo ni reciben avisos de la app; tú les mandas los recordatorios por WhatsApp.
          </p>
          <GuestAdder groupId={id} free={free} />
        </section>
      )}

      {canManage && guests > 0 && <p className="text-sm text-slate-600">{group.memberships.length} participantes · {guests} anotado(s) a mano, sin cuenta.</p>}

      <ul className="grid gap-3 sm:grid-cols-2">
        {group.memberships.map((m) => {
          const guest = isGuest(m);
          const phone = memberPhone(m);
          return (
            <li key={m.id} className="card space-y-3">
              <div className="flex items-center gap-3">
                <Avatar src={fileUrl(memberPhoto(m))} name={memberName(m)} size={56} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{memberName(m)} {m.isOrganizer && <span className="badge bg-gold-400 text-white">Organizador</span>}</p>
                  {m.turnNumber && <p className="text-sm text-slate-600">Turno #{m.turnNumber}{m.reserved ? " (reservado)" : ""}</p>}
                  {canManage && phone && <p className="text-xs text-slate-500">{telefonoVisible(phone)}</p>}
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {m.user ? (
                  <>
                    <TrustBadge score={m.user.trustScore} />
                    <CiBadge m={m} />
                  </>
                ) : (
                  <span className="badge bg-slate-100 text-slate-600">Sin cuenta · anotado por el organizador</span>
                )}
              </div>
              {canManage && (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  {m.user?.ciFrontKey && m.user.ciStatus !== "SIN_CI" && (
                    <>
                      <a href={fileUrl(m.user.ciFrontKey)!} target="_blank" className="text-brand-700 underline">CI anverso</a>
                      {m.user.ciBackKey && <a href={fileUrl(m.user.ciBackKey)!} target="_blank" className="text-brand-700 underline">CI reverso</a>}
                      <span className="text-xs text-slate-500">N° {m.user.ciNumber} {m.user.ciExtension}</span>
                    </>
                  )}
                  {m.user && !m.isOrganizer && m.user.ciStatus !== "SIN_CI" && m.user.ciStatus !== "VERIFICADO" && editable && (
                    <form action={verifyCi} className="flex gap-1">
                      <input type="hidden" name="membershipId" value={m.id} />
                      <input type="hidden" name="groupId" value={id} />
                      {m.ciGroupStatus !== "VERIFICADO" && <button name="decision" value="aprobar" className="btn-primary px-2 py-1 text-xs">Verificar</button>}
                      {m.ciGroupStatus !== "RECHAZADO" && <button name="decision" value="rechazar" className="btn-secondary px-2 py-1 text-xs">{m.ciGroupStatus === "VERIFICADO" ? "Anular revisión" : "Rechazar"}</button>}
                    </form>
                  )}
                  {!m.isOrganizer && phone && (
                    <a className="btn-whatsapp px-3 py-1.5 text-xs" target="_blank" href={waLink(infoMsg(m), phone)}>
                      {m.turnNumber ? "Enviar su turno" : "Avisar por WhatsApp"}
                    </a>
                  )}
                  {editable && !m.isOrganizer && (
                    <form action={removeMember}><input type="hidden" name="membershipId" value={m.id} /><button className="text-xs text-alert-600 underline">Quitar</button></form>
                  )}
                </div>
              )}
              {canManage && guest && group.status !== "FINALIZADO" && group.status !== "CANCELADO" && (
                <details className="text-sm">
                  <summary className="cursor-pointer text-slate-600 underline">Corregir nombre o celular</summary>
                  <GuestEditor membershipId={m.id} name={memberName(m)} phone={phone ? phone.slice(3) : ""} />
                </details>
              )}
            </li>
          );
        })}
      </ul>

      {canManage && group.joinMode !== "CODIGO" && group.status === "INSCRIPCION" && (
        <section className="card space-y-4">
          <h2 className="h2">Invitaciones personales</h2>
          <p className="text-sm text-slate-600">Para quienes sí usarán la app. Cada enlace sirve para una sola persona.</p>
          <InvitationCreator groupId={id} />
          <ul className="divide-y text-sm">
            {invitations.map((inv) => {
              const link = `${url}/unirse/${inv.token}`;
              return (
                <li key={inv.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span>{inv.label ?? "Sin nombre"} {inv.usedAt ? <span className="badge bg-emerald-100 text-emerald-800">Usada</span> : <span className="badge bg-slate-100 text-slate-600">Disponible</span>}</span>
                  {!inv.usedAt && (
                    <span className="flex items-center gap-2">
                      <a className="btn-whatsapp px-3 py-1.5 text-xs" target="_blank" href={waLink(`Hola${inv.label ? ` ${inv.label}` : ""}, te invito a mi pasanaku "${group.name}". Regístrate con tu foto aquí: ${link}`)}>Enviar</a>
                      <form action={revokeInvitation}><input type="hidden" name="id" value={inv.id} /><button className="text-xs text-slate-500 underline">Anular</button></form>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
