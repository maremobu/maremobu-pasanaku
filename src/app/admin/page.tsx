import { requireAdmin } from "@/lib/session";
import { db } from "@/lib/db";
import { bs, fecha, telefonoVisible } from "@/lib/format";
import { fileUrl } from "@/lib/storage";
import { exchangeRate, getSetting } from "@/lib/settings";
import { reviewSubscriptionPayment, adminVerifyCi } from "@/app/actions/billing";
import { SettingsForm } from "./settings-form";
import { ResetTool } from "./reset-tool";
import { BackupButtonLazy } from "./backup-button-lazy";
import { emailConfigured } from "@/lib/email";
import { supportInfo } from "@/lib/support";
import { sourceLabel } from "@/lib/source";

export const metadata = { title: "Administración" };

const daysAgo = (n: number) => new Date(Date.now() - n * 86400000);

export default async function Admin() {
  await requireAdmin();
  const since = daysAgo(30);
  const [support, srcAll, src30] = await Promise.all([
    supportInfo(),
    db.user.groupBy({ by: ["signupSource"], _count: { _all: true } }),
    db.user.groupBy({ by: ["signupSource"], where: { createdAt: { gte: since } }, _count: { _all: true } }),
  ]);
  const sources = srcAll
    .map((r) => ({ key: r.signupSource, total: r._count._all, last30: src30.find((x) => x.signupSource === r.signupSource)?._count._all ?? 0 }))
    .sort((a, b) => b.last30 - a.last30 || b.total - a.total);
  const [payments, cis, stats, rate, payTo, qrKey] = await Promise.all([
    db.subscriptionPayment.findMany({ where: { status: "REPORTADO" }, include: { user: true }, orderBy: { createdAt: "asc" } }),
    db.user.findMany({ where: { ciStatus: "PENDIENTE" }, orderBy: { updatedAt: "asc" }, take: 50 }),
    Promise.all([db.user.count(), db.group.count({ where: { status: "ACTIVO" } }), db.user.count({ where: { paidUntil: { gt: new Date() } } })]),
    exchangeRate(), getSetting("datos_pago", ""), getSetting("qr_plataforma", ""),
  ]);
  return (
    <div className="space-y-6">
      <h1 className="h1">Administración MAREMOBU</h1>
      <div className="grid grid-cols-3 gap-3 text-center">
        {[["Usuarios", stats[0]], ["Grupos activos", stats[1]], ["Suscripciones pagadas", stats[2]]].map(([l, v]) => (
          <div key={l} className="card"><p className="text-2xl font-bold text-brand-700">{v}</p><p className="text-xs text-slate-500">{l}</p></div>
        ))}
      </div>

      <section className="card space-y-3">
        <h2 className="h2">¿De dónde llegan los registros?</h2>
        <table className="w-full text-sm">
          <thead><tr className="text-left text-xs text-slate-500"><th className="py-1">Origen</th><th className="text-right">Últimos 30 días</th><th className="text-right">Total</th></tr></thead>
          <tbody className="divide-y">
            {sources.map((r) => (
              <tr key={r.key ?? "null"}><td className="py-1.5">{sourceLabel(r.key)}</td><td className="text-right font-semibold">{r.last30}</td><td className="text-right">{r.total}</td></tr>
            ))}
          </tbody>
        </table>
        <p className="hint">
          En cada anuncio usa un enlace con su origen, por ejemplo: <code className="break-all">pasanaku.mauromoreira.com/?utm_source=tiktok&amp;utm_campaign=lanzamiento</code>.
          Sin enlace marcado, la app lo deduce cuando puede (navegador de Facebook, Instagram o TikTok).
        </p>
      </section>

      <section className="card space-y-3">
        <h2 className="h2">Pagos de suscripción por revisar ({payments.length})</h2>
        <ul className="divide-y text-sm">
          {payments.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span>{p.user.name} · {telefonoVisible(p.user.phone)} · {p.months} mes(es) · {bs(p.amountBs)} · {p.method} · {fecha(p.createdAt)}</span>
              <span className="flex items-center gap-2">
                {p.receiptKey && <a className="text-brand-700 underline" target="_blank" href={fileUrl(p.receiptKey)!}>Comprobante</a>}
                <form action={reviewSubscriptionPayment} className="flex gap-1">
                  <input type="hidden" name="id" value={p.id} />
                  <button name="decision" value="aprobar" className="btn-primary px-2 py-1 text-xs">Aprobar</button>
                  <button name="decision" value="rechazar" className="btn-secondary px-2 py-1 text-xs">Rechazar</button>
                </form>
              </span>
            </li>
          ))}
          {payments.length === 0 && <li className="py-2 text-slate-400">Nada pendiente.</li>}
        </ul>
      </section>

      <section className="card space-y-3">
        <h2 className="h2">CI por verificar ({cis.length})</h2>
        <ul className="divide-y text-sm">
          {cis.map((u) => (
            <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span>{u.name} · CI {u.ciNumber} {u.ciExtension}</span>
              <span className="flex items-center gap-2">
                {u.ciFrontKey && <a className="text-brand-700 underline" target="_blank" href={fileUrl(u.ciFrontKey)!}>Anverso</a>}
                {u.ciBackKey && <a className="text-brand-700 underline" target="_blank" href={fileUrl(u.ciBackKey)!}>Reverso</a>}
                <form action={adminVerifyCi} className="flex gap-1">
                  <input type="hidden" name="userId" value={u.id} />
                  <button name="decision" value="aprobar" className="btn-primary px-2 py-1 text-xs">Verificar</button>
                  <button name="decision" value="rechazar" className="btn-secondary px-2 py-1 text-xs">Rechazar</button>
                </form>
              </span>
            </li>
          ))}
          {cis.length === 0 && <li className="py-2 text-slate-400">Nada pendiente.</li>}
        </ul>
      </section>

      <section className="card space-y-3">
        <h2 className="h2">Respaldo de la información</h2>
        <p className="text-sm text-slate-600">Descarga todos los datos (usuarios, grupos, turnos, pagos y suscripciones) en un Excel y una copia exacta (.json).
          Hazlo cada semana y guárdalos en tu disco. No incluye contraseñas ni las fotos.</p>
        <BackupButtonLazy />
      </section>

      <section className="card space-y-3">
        <h2 className="h2">Recuperar cuenta de un usuario</h2>
        <p className="text-sm text-slate-600">Genera un enlace de un solo uso para que la persona cree una contraseña nueva, y envíaselo por WhatsApp.
          Recuperación por correo: <strong>{emailConfigured() ? "activa" : "pendiente de configurar (RESEND_API_KEY)"}</strong>.</p>
        <ResetTool />
      </section>

      <section className="card space-y-3">
        <h2 className="h2">Configuración de cobro</h2>
        <SettingsForm rate={rate} payTo={payTo} qrUrl={fileUrl(qrKey || null)} supportWa={support.whatsapp} supportEmail={support.email} />
      </section>
    </div>
  );
}
