/* eslint-disable @next/next/no-img-element */
import { notFound } from "next/navigation";
import { getGroupAccess, potAmount } from "@/lib/groups";
import { db } from "@/lib/db";
import { bs, fecha, duracion } from "@/lib/format";
import { fileUrl } from "@/lib/storage";
import { graceMs, isPast } from "@/lib/schedule";
import { waLink } from "@/lib/whatsapp";
import { baseUrl } from "@/lib/url";
import { Avatar } from "@/components/avatar";
import { TrustBadge } from "@/components/trust-badge";
import { confirmPayment, rejectPayment, markUnpaid, markDelivered } from "@/app/actions/rounds";
import { QrUpload } from "./qr-upload";
import { PayForm } from "./pay-form";

const CST = {
  PENDIENTE: ["Pendiente", "bg-slate-100 text-slate-600"],
  REPORTADO: ["Reportado", "bg-sky-100 text-sky-800"],
  CONFIRMADO: ["Confirmado ✔", "bg-emerald-100 text-emerald-800"],
  RECHAZADO: ["Rechazado", "bg-red-100 text-red-700"],
} as const;

export default async function RoundPage({ params }: { params: Promise<{ id: string; n: string }> }) {
  const { id, n } = await params;
  const { group, me, isOrganizer, isAdmin } = await getGroupAccess(id);
  const round = await db.round.findUnique({
    where: { groupId_number: { groupId: id, number: Number(n) || 0 } },
    include: {
      recipient: { include: { user: true } },
      contributions: { include: { membership: { include: { user: true } } }, orderBy: { membership: { turnNumber: "asc" } } },
    },
  });
  if (!round) notFound();
  const canManage = isOrganizer || isAdmin;
  const isRecipient = me?.id === round.recipientId;
  const mine = me ? round.contributions.find((c) => c.membershipId === me.id) : undefined;
  const lateAt = round.dueAt.getTime() + graceMs(group.graceValue, group.graceUnit);
  const overdue = isPast(lateAt);
  const closed = round.status === "ENTREGADA";
  const url = await baseUrl();
  const roundUrl = `${url}/grupos/${id}/rondas/${round.number}`;
  const pending = round.contributions.filter((c) => c.status !== "CONFIRMADO");
  const groupMsg = `📢 Pasanaku "${group.name}" · Ronda ${round.number}\nCobra: ${round.recipient.user.name}\nCuota: ${bs(group.contributionAmount)}\nPagar hasta: ${fecha(round.dueAt)}\nPaga y sube tu comprobante aquí: ${roundUrl}`;

  return (
    <div className="space-y-5">
      <section className="card flex flex-wrap items-center gap-4">
        <Avatar src={fileUrl(round.recipient.user.photoKey)} name={round.recipient.user.name} size={72} />
        <div className="flex-1">
          <p className="text-xs font-semibold uppercase text-slate-500">Ronda {round.number} de {group.slots} · {round.status === "ENTREGADA" ? "entregada" : round.status === "EN_CURSO" ? "en curso" : "próxima"}</p>
          <p className="text-xl font-bold">Cobra {round.recipient.user.name}{isRecipient && " (tú)"}</p>
          <p className="text-sm">Recibe <strong>{bs(potAmount(group))}</strong> · pagar hasta <strong>{fecha(round.dueAt)}</strong></p>
          <p className="text-xs text-slate-500">Mora de {bs(group.lateFeeAmount)} después de {duracion(group.graceValue, group.graceUnit)} de tolerancia</p>
        </div>
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        <section className="card space-y-3">
          <h2 className="h2">QR para pagar a {round.recipient.user.name.split(" ")[0]}</h2>
          {round.recipientQrKey ? (
            <a href={fileUrl(round.recipientQrKey)!} target="_blank" className="block">
              <img src={fileUrl(round.recipientQrKey)!} alt="QR de cobro" className="mx-auto max-h-80 rounded-xl border" />
            </a>
          ) : (
            <p className="text-sm text-slate-500">{isRecipient ? "Sube tu QR de cobro para que todos te paguen." : "Quien cobra aún no subió su QR. También puedes pagar en efectivo."}</p>
          )}
          {(isRecipient || canManage) && !closed && <QrUpload roundId={round.id} hasQr={!!round.recipientQrKey} />}
        </section>

        {mine && (
          <section className="card space-y-3">
            <h2 className="h2">Mi cuota: {bs(group.contributionAmount)}</h2>
            <span className={`badge ${CST[mine.status][1]}`}>{CST[mine.status][0]}</span>
            {mine.status === "CONFIRMADO" ? (
              <p className="text-sm text-slate-600">Pagado por {mine.method === "QR" ? "QR" : "efectivo"}{Number(mine.lateFee) > 0 ? ` con multa de ${bs(mine.lateFee)}` : ""}.</p>
            ) : closed ? null : (
              <>
                {overdue && Number(group.lateFeeAmount) > 0 && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">Estás en mora: se aplicará una multa de {bs(group.lateFeeAmount)}.</p>}
                {mine.status === "RECHAZADO" && <p className="text-sm text-alert-600">El organizador rechazó tu comprobante. Vuelve a reportarlo.</p>}
                {mine.status === "REPORTADO" && <p className="text-sm text-slate-600">Ya reportaste tu pago. Puedes volver a enviarlo si te equivocaste.</p>}
                <PayForm roundId={round.id} />
              </>
            )}
          </section>
        )}
        {isRecipient && !mine && (
          <section className="card space-y-2 text-sm">
            <h2 className="h2">¡Es tu turno! 🎉</h2>
            <p>En esta ronda no pagas cuota: recibes {bs(potAmount(group))}.</p>
            <p>Llevan {round.contributions.filter((c) => c.status === "CONFIRMADO").length} de {round.contributions.length} pagos confirmados.</p>
          </section>
        )}
      </div>

      <section className="card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="h2">Pagos de la ronda</h2>
          {canManage && !closed && (
            <a className="btn-whatsapp text-xs" target="_blank" href={waLink(groupMsg)}>Recordar al grupo por WhatsApp</a>
          )}
        </div>
        <ul className="divide-y">
          {round.contributions.map((c) => {
            const u = c.membership.user;
            const reminder = `Hola ${u.name.split(" ")[0]} 👋 Te recuerdo tu cuota de ${bs(group.contributionAmount)} del pasanaku "${group.name}" (ronda ${round.number}, cobra ${round.recipient.user.name}). Fecha límite: ${fecha(round.dueAt)}. Sube tu comprobante aquí: ${roundUrl}`;
            return (
              <li key={c.id} className="flex flex-wrap items-center gap-3 py-3">
                <Avatar src={fileUrl(u.photoKey)} name={u.name} size={36} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{u.name}</p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                    <span className={`badge ${CST[c.status][1]}`}>{CST[c.status][0]}</span>
                    {c.method && <span className="badge bg-slate-100 text-slate-600">{c.method === "QR" ? "QR" : "Efectivo"}</span>}
                    {Number(c.lateFee) > 0 && <span className="badge bg-red-100 text-red-700">Multa {bs(c.lateFee)}</span>}
                    {c.note === "IMPAGO" && <span className="badge bg-red-600 text-white">Impago</span>}
                    {canManage && <TrustBadge score={u.trustScore} />}
                  </div>
                  {c.note && c.note !== "IMPAGO" && <p className="mt-1 text-xs text-slate-500">“{c.note}”</p>}
                </div>
                {canManage && (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {c.receiptKey && <a href={fileUrl(c.receiptKey)!} target="_blank" className="text-brand-700 underline">Comprobante</a>}
                    {c.status !== "CONFIRMADO" && (
                      <>
                        <form action={confirmPayment} className="flex items-center gap-1">
                          <input type="hidden" name="contributionId" value={c.id} />
                          {c.status !== "REPORTADO" && (
                            <select name="method" className="input w-auto px-2 py-1 text-xs" defaultValue="EFECTIVO">
                              <option value="EFECTIVO">Efectivo</option><option value="QR">QR</option>
                            </select>
                          )}
                          <button className="btn-primary px-2 py-1 text-xs">{c.status === "REPORTADO" ? "Confirmar" : "Registrar pago"}</button>
                        </form>
                        {c.status === "REPORTADO" && (
                          <form action={rejectPayment}><input type="hidden" name="contributionId" value={c.id} /><button className="btn-secondary px-2 py-1 text-xs">Rechazar</button></form>
                        )}
                        <a className="btn-whatsapp px-2 py-1 text-xs" target="_blank" href={waLink(reminder, u.phone)}>Recordar</a>
                        {overdue && c.note !== "IMPAGO" && (
                          <form action={markUnpaid}><input type="hidden" name="contributionId" value={c.id} /><button className="text-alert-600 underline">Marcar impago</button></form>
                        )}
                      </>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {canManage && !closed && (
        <section className="card space-y-3">
          <h2 className="h2">Entregar el pozo</h2>
          {pending.length > 0 && <p className="text-sm text-yellow-800">Faltan {pending.length} pago(s) por confirmar.</p>}
          <form action={markDelivered} className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="roundId" value={round.id} />
            <select name="method" className="input w-auto" defaultValue="QR">
              <option value="QR">Entregado por QR / transferencia</option>
              <option value="EFECTIVO">Entregado en efectivo</option>
            </select>
            <button className="btn-primary">Marcar como entregado a {round.recipient.user.name.split(" ")[0]}</button>
          </form>
          <a className="text-sm text-[#128C7E] underline" target="_blank"
            href={waLink(`✅ Pasanaku "${group.name}": se entregó el pozo de la ronda ${round.number} a ${round.recipient.user.name}. ¡Gracias a todos por pagar!`)}>
            Avisar al grupo que se entregó
          </a>
        </section>
      )}
      {closed && round.deliveredAt && <p className="text-center text-sm text-brand-700">Pozo entregado el {fecha(round.deliveredAt)} ({round.deliveryMethod === "QR" ? "QR" : "efectivo"}).</p>}
    </div>
  );
}
