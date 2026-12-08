"use client";
import { useActionState } from "react";
import { saveSettings } from "@/app/actions/billing";
import { FormMessage, SubmitButton } from "@/components/form-bits";
import { ImageInput } from "@/components/image-input";

export function SettingsForm({ rate, payTo, qrUrl }: { rate: number; payTo: string; qrUrl: string | null }) {
  const [state, action] = useActionState(saveSettings, undefined);
  return (
    <form action={action} className="space-y-3">
      <div><label className="label">Tipo de cambio (Bs por 1 USD)</label><input name="rate" type="number" step="0.01" min="0.01" className="input" defaultValue={rate} required /></div>
      <div><label className="label">Datos para pagar (banco, cuenta, titular)</label><textarea name="payTo" rows={3} className="input" defaultValue={payTo} /></div>
      <ImageInput name="qr" label="QR de cobro de MAREMOBU" maxSide={1400} initialUrl={qrUrl} />
      <FormMessage state={state} />
      <SubmitButton>Guardar</SubmitButton>
    </form>
  );
}
