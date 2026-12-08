import type { GroupStatus } from "@/generated/prisma/enums";

const MAP: Record<GroupStatus, [string, string]> = {
  INSCRIPCION: ["Inscripción abierta", "bg-sky-100 text-sky-800"],
  SORTEO: ["Sorteo", "bg-purple-100 text-purple-800"],
  ACTIVO: ["En curso", "bg-emerald-100 text-emerald-800"],
  FINALIZADO: ["Finalizado", "bg-slate-200 text-slate-700"],
  CANCELADO: ["Cancelado", "bg-red-100 text-red-700"],
};

export function GroupStatusBadge({ status }: { status: GroupStatus }) {
  const [label, cls] = MAP[status];
  return <span className={`badge ${cls}`}>{label}</span>;
}
