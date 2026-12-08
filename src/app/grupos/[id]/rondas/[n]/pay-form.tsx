"use client";
import { useActionState, useState } from "react";
import { reportPayment } from "@/app/actions/rounds";
import { FormMessage, SubmitButton } from "@/components/form-bits";
import { ImageInput } from "@/components/image-input";

export function PayForm({ roundId }: { roundId: string }) {
  const [state, action] = useActionState(reportPayment, undefined);
  const [method, setMethod] = useState<"QR" | "EFECTIVO">("QR");
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="roundId" value={roundId} />
      <div className="grid grid-cols-2 gap-2">
        {(["QR", "EFECTIVO"] as const).map((m) => (
          <label key={m} className={`cursor-pointer rounded-xl border px-3 py-2 text-center text-sm font-semibold ${method === m ? "border-brand-600 bg-brand-50 text-brand-700" : "border-slate-300"}`}>
            <input type="radio" name="method" value={m} checked={method === m} onChange={() => setMethod(m)} className="sr-only" />
            {m === "QR" ? "📱 Pagué por QR" : "💵 Pagué en efectivo"}
          </label>
        ))}
      </div>
      {method === "QR" && <ImageInput name="receipt" label="Comprobante" required maxSide={1400} />}
      <div><label className="label">Nota (opcional)</label><input name="note" className="input" placeholder={method === "EFECTIVO" ? "Ej.: entregué a Juan el lunes" : ""} /></div>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingText="Enviando…">Reportar pago</SubmitButton>
    </form>
  );
}
