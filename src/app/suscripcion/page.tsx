/* eslint-disable @next/next/no-img-element */
import { requireUser } from "@/lib/session";
import { db } from "@/lib/db";
import { bs, fecha } from "@/lib/format";
import { exchangeRate, getSetting, subscriptionState, SUBSCRIPTION_USD } from "@/lib/settings";
import { fileUrl } from "@/lib/storage";
import { SubscriptionForm } from "./subscription-form";

export const metadata = { title: "Suscripción" };

export default async function Page() {
  const user = await requireUser();
  const sub = subscriptionState(user);
  const [rate, qrKey, payTo, payments] = await Promise.all([
    exchangeRate(), getSetting("qr_plataforma", ""), getSetting("datos_pago", ""),
    db.subscriptionPayment.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 10 }),
  ]);
  const ST = { REPORTADO: "En revisión", CONFIRMADO: "Confirmado", RECHAZADO: "Rechazado" };
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="h1">Suscripción de organizador</h1>
      <div className="card space-y-1 text-sm">
        <p>Participar en grupos es <strong>gratis</strong>. Para <strong>crear y administrar</strong> pasanakus: primer mes gratis y luego <strong>USD {SUBSCRIPTION_USD} al mes</strong> (≈ {bs(SUBSCRIPTION_USD * rate)} al tipo de cambio {rate}).</p>
        <p className="pt-2">
          Estado:{" "}
          {sub.neverStarted ? "tu mes gratis empieza al crear tu primer grupo."
            : sub.active ? `${sub.onTrial ? "mes gratis" : "activa"} hasta el ${fecha(sub.until!, false)}.`
            : <span className="font-semibold text-alert-600">vencida desde el {fecha(sub.until!, false)}.</span>}
        </p>
      </div>
      <section className="card space-y-4">
        <h2 className="h2">Pagar suscripción</h2>
        {qrKey ? <img src={fileUrl(qrKey)!} alt="QR de pago MAREMOBU" className="mx-auto max-h-72 rounded-xl border" /> : <p className="text-sm text-slate-500">El QR de pago aún no está configurado.</p>}
        {payTo && <p className="whitespace-pre-line rounded-xl bg-slate-100 p-3 text-sm">{payTo}</p>}
        <SubscriptionForm rate={rate} usd={SUBSCRIPTION_USD} />
      </section>
      {payments.length > 0 && (
        <section className="card">
          <h2 className="h2 mb-2">Mis pagos</h2>
          <ul className="divide-y text-sm">
            {payments.map((p) => (
              <li key={p.id} className="flex justify-between py-2"><span>{fecha(p.createdAt)} · {p.months} mes(es) · {bs(p.amountBs)}</span><span className="font-semibold">{ST[p.status]}</span></li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
