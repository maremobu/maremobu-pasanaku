import { getGroupAccess } from "@/lib/groups";
import { db } from "@/lib/db";
import { baseUrl } from "@/lib/url";
import { fileUrl } from "@/lib/storage";
import { telefonoVisible } from "@/lib/format";
import { waLink } from "@/lib/whatsapp";
import { Avatar } from "@/components/avatar";
import { TrustBadge } from "@/components/trust-badge";
import { removeMember, verifyCi, revokeInvitation } from "@/app/actions/groups";
import { InvitationCreator } from "./invitation-creator";

const CI_BADGE = {
  SIN_CI: ["Sin CI", "bg-slate-100 text-slate-600"],
  PENDIENTE: ["CI por verificar", "bg-yellow-100 text-yellow-800"],
  VERIFICADO: ["CI verificado ✔", "bg-emerald-100 text-emerald-800"],
  RECHAZADO: ["CI rechazado", "bg-red-100 text-red-700"],
} as const;

export default async function Members({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { group, isOrganizer, isAdmin } = await getGroupAccess(id);
  const canManage = isOrganizer || isAdmin;
  const editable = ["INSCRIPCION", "SORTEO"].includes(group.status);
  const invitations = canManage ? await db.invitation.findMany({ where: { groupId: id }, orderBy: { createdAt: "desc" } }) : [];
  const url = await baseUrl();

  return (
    <div className="space-y-6">
      <ul className="grid gap-3 sm:grid-cols-2">
        {group.memberships.map((m) => {
          const [ciLabel, ciCls] = CI_BADGE[m.user.ciStatus];
          return (
            <li key={m.id} className="card space-y-3">
              <div className="flex items-center gap-3">
                <Avatar src={fileUrl(m.user.photoKey)} name={m.user.name} size={56} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{m.user.name} {m.isOrganizer && <span className="badge bg-gold-400 text-white">Organizador</span>}</p>
                  {m.turnNumber && <p className="text-sm text-slate-600">Turno #{m.turnNumber}{m.reserved ? " (reservado)" : ""}</p>}
                  {canManage && <p className="text-xs text-slate-500">{telefonoVisible(m.user.phone)}</p>}
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <TrustBadge score={m.user.trustScore} />
                <span className={`badge ${ciCls}`}>{ciLabel}</span>
              </div>
              {canManage && (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  {m.user.ciFrontKey && m.user.ciStatus !== "SIN_CI" && (
                    <>
                      <a href={fileUrl(m.user.ciFrontKey)!} target="_blank" className="text-brand-700 underline">CI anverso</a>
                      {m.user.ciBackKey && <a href={fileUrl(m.user.ciBackKey)!} target="_blank" className="text-brand-700 underline">CI reverso</a>}
                      <span className="text-xs text-slate-500">N° {m.user.ciNumber} {m.user.ciExtension}</span>
                    </>
                  )}
                  {m.user.ciStatus === "PENDIENTE" && (
                    <form action={verifyCi} className="flex gap-1">
                      <input type="hidden" name="userId" value={m.userId} />
                      <input type="hidden" name="groupId" value={id} />
                      <button name="decision" value="aprobar" className="btn-primary px-2 py-1 text-xs">Verificar</button>
                      <button name="decision" value="rechazar" className="btn-secondary px-2 py-1 text-xs">Rechazar</button>
                    </form>
                  )}
                  {!m.isOrganizer && (
                    <a className="text-[#128C7E] underline" target="_blank" href={waLink(`Hola ${m.user.name.split(" ")[0]}, te escribo por el pasanaku "${group.name}".`, m.user.phone)}>WhatsApp</a>
                  )}
                  {editable && !m.isOrganizer && (
                    <form action={removeMember}><input type="hidden" name="membershipId" value={m.id} /><button className="text-xs text-alert-600 underline">Quitar</button></form>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {canManage && group.joinMode !== "CODIGO" && group.status === "INSCRIPCION" && (
        <section className="card space-y-4">
          <h2 className="h2">Invitaciones personales</h2>
          <p className="text-sm text-slate-600">Cada enlace sirve para una sola persona.</p>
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
