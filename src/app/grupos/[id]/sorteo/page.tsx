import { redirect } from "next/navigation";
import { getGroupAccess } from "@/lib/groups";
import { toBoliviaInput } from "@/lib/format";
import { db } from "@/lib/db";
import { Roulette } from "./roulette";
import { ReservationTable } from "./reservation-table";
import { StartForm } from "./start-form";
import { resetDraw, reopenRegistration } from "@/app/actions/groups";
import { memberName } from "@/lib/members";

export const metadata = { title: "Sorteo" };

export default async function DrawPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { group, isOrganizer, isAdmin } = await getGroupAccess(id);
  if (!["INSCRIPCION", "SORTEO"].includes(group.status)) redirect(`/grupos/${id}/rondas`);
  const canManage = isOrganizer || isAdmin;
  const allAssigned = group.memberships.every((m) => m.turnNumber !== null) && group.memberships.length === group.slots;
  const draws = await db.drawEvent.count({ where: { groupId: id } });

  return (
    <div className="space-y-6">
      {group.status === "INSCRIPCION" && (
        <div className="card text-sm">
          {canManage
            ? "Puedes ir reservando números ahora. La ruleta se habilita cuando cierres la inscripción (en Resumen)."
            : "El sorteo empieza cuando el organizador cierre la inscripción."}
        </div>
      )}

      {canManage && (
        <section className="card space-y-3">
          <div>
            <h2 className="h2">1. Reservar números</h2>
            <p className="text-sm text-slate-600">El número 1 es del organizador por defecto. Asigna los turnos ya acordados; el resto entra a la ruleta.</p>
          </div>
          <ReservationTable
            groupId={id}
            slots={group.slots}
            members={group.memberships.map((m) => ({ id: m.id, name: memberName(m), turnNumber: m.turnNumber, reserved: m.reserved }))}
          />
        </section>
      )}

      {group.status === "SORTEO" && (
        <section className="card space-y-3">
          <h2 className="h2">{canManage ? "2. Ruleta en vivo" : "Ruleta en vivo"}</h2>
          <p className="text-sm text-slate-600">Todos los participantes ven el giro al mismo tiempo desde su celular. Cada resultado queda registrado.</p>
          <Roulette groupId={id} canSpin={canManage} />
          {canManage && (
            <div className="flex flex-wrap gap-3 text-xs">
              {draws > 0 && <form action={resetDraw}><input type="hidden" name="groupId" value={id} /><button className="text-slate-500 underline">Reiniciar sorteo</button></form>}
              {draws === 0 && <form action={reopenRegistration}><input type="hidden" name="groupId" value={id} /><button className="text-slate-500 underline">Volver a abrir inscripción</button></form>}
            </div>
          )}
        </section>
      )}

      {canManage && group.status === "SORTEO" && allAssigned && (
        <section className="card space-y-3">
          <h2 className="h2">3. Iniciar el pasanaku</h2>
          <StartForm groupId={id} defaultStart={group.startAt ? toBoliviaInput(group.startAt) : ""} />
        </section>
      )}
    </div>
  );
}
