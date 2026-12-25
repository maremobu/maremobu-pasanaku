"use client";
import { useActionState } from "react";
import { saveSettings } from "@/app/actions/billing";
import { FormMessage, SubmitButton } from "@/components/form-bits";
import { ImageInput } from "@/components/image-input";

export function SettingsForm({ rate, payTo, qrUrl, supportWa, supportEmail }: { rate: number; payTo: string; qrUrl: string | null; supportWa: string; supportEmail: string }) {
  const [state, action] = useActionState(saveSettings, undefined);
  return (
    <form action={action} className="space-y-3">
      <div><label className="label">Tipo de cambio (Bs por 1 USD)</label><input name="rate" type="number" step="0.01" min="0.01" className="input" defaultValue={rate} required /></div>
      <div><label className="label">Datos para pagar (banco, cuenta, titular)</label><textarea name="payTo" rows={3} className="input" defaultValue={payTo} /></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label">WhatsApp de soporte</label><input name="supportWa" className="input" inputMode="tel" defaultValue={supportWa} required /><p className="hint">8 dígitos de Bolivia, o con código de país.</p></div>
        <div><label className="label">Correo de soporte</label><input name="supportEmail" type="email" className="input" defaultValue={supportEmail} required /></div>
      </div>
      <ImageInput name="qr" label="QR de cobro de MAREMOBU" maxSide={1400} initialUrl={qrUrl} />
      <FormMessage state={state} />
      <SubmitButton>Guardar</SubmitButton>
    </form>
  );
}
