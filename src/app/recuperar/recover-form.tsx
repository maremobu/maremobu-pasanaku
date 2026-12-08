"use client";
import { useActionState } from "react";
import { requestReset } from "@/app/actions/recovery";
import { FormMessage, SubmitButton } from "@/components/form-bits";

export function RecoverForm() {
  const [state, action] = useActionState(requestReset, undefined);
  return (
    <form action={action} className="card space-y-4">
      <div><label className="label">Celular o correo</label><input name="identifier" className="input" required autoComplete="username" placeholder="7XXXXXXX o tu@correo.com" /></div>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingText="Enviando…">Enviar enlace</SubmitButton>
    </form>
  );
}
