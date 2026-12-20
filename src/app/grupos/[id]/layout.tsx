import { getGroupAccess } from "@/lib/groups";
import { bs, periodo } from "@/lib/format";
import { GroupStatusBadge } from "@/components/status-badge";
import { GroupTabs } from "@/components/group-tabs";
import Link from "next/link";

export default async function GroupLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { group, isOrganizer, isAdmin, organizerActive } = await getGroupAccess(id);
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="h1">{group.name}</h1>
          <GroupStatusBadge status={group.status} />
        </div>
        <p className="text-sm text-slate-600">
          {bs(group.contributionAmount)} {periodo(group.frequencyValue, group.frequencyUnit)} · {group.slots} turnos · organiza {group.organizer.name}
        </p>
      </div>
      {!organizerActive && (
        <div className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
          {isOrganizer
            ? <>Tu suscripción venció: renueva para seguir administrando. <Link href="/suscripcion" className="font-semibold underline">Renovar</Link></>
            : "La suscripción del organizador está vencida; algunas acciones están en pausa."}
        </div>
      )}
      <GroupTabs id={id} showDraw={group.status === "SORTEO" || group.status === "INSCRIPCION"} showEdit={isOrganizer || isAdmin} />
      {children}
    </div>
  );
}
