"use client";
import { useActionState } from "react";
import { uploadRecipientQr } from "@/app/actions/rounds";
import { FormMessage, SubmitButton } from "@/components/form-bits";
import { ImageInput } from "@/components/image-input";

export function QrUpload({ roundId, hasQr }: { roundId: string; hasQr: boolean }) {
  const [state, action] = useActionState(uploadRecipientQr, undefined);
  return (
    <form action={action} className="space-y-2 border-t pt-3">
      <input type="hidden" name="roundId" value={roundId} />
      <ImageInput name="qr" label={hasQr ? "Cambiar QR" : "Subir mi QR de cobro"} required maxSide={1400} hint="Captura del QR de tu banco o billetera." />
      <FormMessage state={state} />
      <SubmitButton className="btn-secondary w-full">Guardar QR</SubmitButton>
    </form>
  );
}
