import { getGroupAccess } from "@/lib/groups";
import { ReportButtons } from "./report-buttons-lazy";

export const metadata = { title: "Reportes" };

export default async function ReportsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { isOrganizer, isAdmin, me } = await getGroupAccess(id);
  const full = isOrganizer || isAdmin;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <section className="card space-y-3">
        <h2 className="h2">{full ? "Reporte completo del grupo" : "Resumen del grupo"}</h2>
        <p className="text-sm text-slate-600">{full ? "Todas las rondas, pagos, moras, multas y la confianza de cada participante." : "Rondas, quién cobra y si ya se entregó el pozo."}</p>
        <ReportButtons groupId={id} kind="grupo" />
      </section>
      {me && (
        <section className="card space-y-3">
          <h2 className="h2">Mi estado de cuenta</h2>
          <p className="text-sm text-slate-600">Tus cuotas, pagos, multas y tu turno de cobro.</p>
          <ReportButtons groupId={id} kind="personal" />
        </section>
      )}
    </div>
  );
}
