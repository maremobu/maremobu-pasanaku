"use client";
import { useActionState } from "react";
import { adminCreateReset } from "@/app/actions/recovery";
import { FormMessage, SubmitButton } from "@/components/form-bits";

export function ResetTool() {
  const [state, action] = useActionState(adminCreateReset, undefined);
  const wa = state?.link && state.phone
    ? `https://wa.me/${state.phone}?text=${encodeURIComponent(`Hola ${state.name?.split(" ")[0]}, este es tu enlace para crear una contraseña nueva en MAREMOBU Pasanaku (vence en 1 hora): ${state.link}`)}`
    : null;
  return (
    <form action={action} className="space-y-3">
      <div className="flex gap-2">
        <input name="phone" className="input" inputMode="tel" placeholder="Celular del usuario" required />
        <SubmitButton pendingText="…">Generar enlace</SubmitButton>
      </div>
      <FormMessage state={state} />
      {wa && <a href={wa} target="_blank" className="btn-whatsapp w-full">Enviar enlace por WhatsApp</a>}
    </form>
  );
}
