import { requireUser } from "@/lib/session";
import { fileUrl } from "@/lib/storage";
import { db } from "@/lib/db";
import { TrustBadge } from "@/components/trust-badge";
import { ProfileForm } from "./profile-form";
import { PasswordForm } from "./password-form";
import { fecha, telefonoVisible } from "@/lib/format";

export const metadata = { title: "Mi perfil" };

const CI_LABEL = { SIN_CI: "Sin CI", PENDIENTE: "Pendiente de verificación", VERIFICADO: "Verificado ✔", RECHAZADO: "Rechazado: vuelve a subirlo" };

export default async function Page() {
  const user = await requireUser();
  const events = await db.trustEvent.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 15 });
  return (
    <div className="grid gap-6 md:grid-cols-[1fr_320px]">
      <section className="space-y-4">
        <h1 className="h1">Mi perfil</h1>
        <p className="text-sm text-slate-600">Celular: {telefonoVisible(user.phone)} · CI: <strong>{CI_LABEL[user.ciStatus]}</strong></p>
        <ProfileForm
          name={user.name} email={user.email} photoUrl={fileUrl(user.photoKey)}
          ciLocked={user.ciStatus === "VERIFICADO"} ciNumber={user.ciNumber} ciExtension={user.ciExtension}
        />
        {!user.email && <p className="rounded-xl bg-yellow-50 px-3 py-2 text-sm text-yellow-800">Agrega tu correo para poder recuperar tu cuenta si olvidas la contraseña.</p>}
        <PasswordForm />
      </section>
      <aside className="card h-fit space-y-3">
        <h2 className="h2">Calificación de confianza</h2>
        <TrustBadge score={user.trustScore} />
        <p className="text-xs text-slate-500">Sube con pagos puntuales (+2) y grupos completados (+10). Baja con moras (−5) e impagos (−15).</p>
        <ul className="divide-y text-sm">
          {events.map((e) => (
            <li key={e.id} className="flex justify-between gap-2 py-1.5">
              <span>{e.reason}<span className="block text-xs text-slate-400">{fecha(e.createdAt)}</span></span>
              <span className={e.delta >= 0 ? "font-semibold text-emerald-700" : "font-semibold text-alert-600"}>{e.delta > 0 ? "+" : ""}{e.delta}</span>
            </li>
          ))}
          {events.length === 0 && <li className="py-2 text-slate-400">Aún sin movimientos.</li>}
        </ul>
      </aside>
    </div>
  );
}
