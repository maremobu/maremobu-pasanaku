"use client";
import { useActionState, useState } from "react";
import { reportSubscriptionPayment } from "@/app/actions/billing";
import { FormMessage, SubmitButton } from "@/components/form-bits";
import { ImageInput } from "@/components/image-input";

export function SubscriptionForm({ rate, usd }: { rate: number; usd: number }) {
  const [state, action] = useActionState(reportSubscriptionPayment, undefined);
  const [months, setMonths] = useState(1);
  const [method, setMethod] = useState("QR");
  return (
    <form action={action} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Meses</label>
          <select name="months" className="input" value={months} onChange={(e) => setMonths(Number(e.target.value))}>
            {[1, 3, 6, 12].map((m) => <option key={m} value={m}>{m} {m === 1 ? "mes" : "meses"}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Medio</label>
          <select name="method" className="input" value={method} onChange={(e) => setMethod(e.target.value)}>
            <option value="QR">QR / transferencia</option><option value="EFECTIVO">Efectivo</option>
          </select>
        </div>
      </div>
      <p className="text-sm">Total: <strong>USD {usd * months}</strong> ≈ <strong>Bs {(usd * months * rate).toFixed(2)}</strong></p>
      {method === "QR" && <ImageInput name="receipt" label="Comprobante" required maxSide={1400} />}
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingText="Enviando…">Reportar pago</SubmitButton>
    </form>
  );
}
