import { notFound } from "next/navigation";
import { getGroupAccess } from "@/lib/groups";
import { db } from "@/lib/db";
import { toBoliviaInput } from "@/lib/format";
import type { GroupLocks } from "@/components/group-form";
import { EditGroupForm, DeleteGroupForm } from "./forms";

export const metadata = { title: "Editar grupo" };

export default async function EditGroupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { group, isOrganizer, isAdmin } = await getGroupAccess(id);
  if (!isOrganizer && !isAdmin) notFound();
  const st = group.status;
  const [confirmed, delivered] = await Promise.all([
    db.contribution.count({ where: { round: { groupId: id }, status: "CONFIRMADO" } }),
    db.round.count({ where: { groupId: id, status: "ENTREGADA" } }),
  ]);
  const closed = st === "FINALIZADO" || st === "CANCELADO";
  const locks: GroupLocks = {
    minSlots: Math.max(2, group.memberships.length),
    slots: st === "INSCRIPCION" ? undefined : "Los turnos quedaron fijos al cerrar la inscripción (para cambiarlos, vuelve a abrir la inscripción desde el Sorteo).",
    amount: closed ? "El pasanaku terminó." : confirmed > 0 ? "Ya hay pagos confirmados con esta cuota." : undefined,
    schedule: closed ? "El pasanaku terminó." : undefined,
    rules: closed ? "El pasanaku terminó." : undefined,
    join: st === "INSCRIPCION" || st === "SORTEO" ? undefined : "La inscripción ya terminó.",
  };
  const otherAccounts = group.memberships.some((m) => m.userId && m.userId !== group.organizerId);
  const canDelete = isAdmin || !otherAccounts || (confirmed === 0 && delivered === 0);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {st === "ACTIVO" && (
        <p className="rounded-xl bg-yellow-50 px-3 py-2 text-sm text-yellow-800">
          El pasanaku está en curso. Si cambias la fecha del primer pago o la frecuencia, se recalculan las fechas de las rondas que aún no se entregaron.
          Avisa al grupo de cualquier cambio.
        </p>
      )}
      <EditGroupForm locks={locks} defaults={{
        id, name: group.name, description: group.description ?? "", contributionAmount: group.contributionAmount.toString(),
        slots: group.slots, frequencyValue: group.frequencyValue, frequencyUnit: group.frequencyUnit,
        startAt: group.startAt ? toBoliviaInput(group.startAt) : "", lateFeeAmount: group.lateFeeAmount.toString(),
        graceValue: group.graceValue, graceUnit: group.graceUnit, joinMode: group.joinMode, requireCi: group.requireCi, minTrustScore: group.minTrustScore,
      }} />

      <section className="card space-y-3 border-2 border-red-200">
        <h2 className="h2 text-red-700">Eliminar grupo</h2>
        {canDelete ? (
          <>
            <p className="text-sm text-slate-600">Para grupos creados por error o de prueba. Se borra todo: participantes, sorteo, rondas, pagos y comprobantes. <strong>No se puede deshacer.</strong></p>
            <DeleteGroupForm groupId={id} />
          </>
        ) : (
          <p className="text-sm text-slate-600">Este grupo no se puede eliminar porque participantes con cuenta ya tienen pagos confirmados o pozos entregados. Así se protege su historial.</p>
        )}
      </section>
    </div>
  );
}
