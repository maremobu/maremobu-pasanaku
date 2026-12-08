"use client";
import { useActionState } from "react";
import { login } from "@/app/actions/auth";
import { FormMessage, SubmitButton } from "@/components/form-bits";

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(login, undefined);
  return (
    <form action={action} className="card space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <div><label className="label">Celular</label><input name="phone" className="input" required inputMode="tel" placeholder="7XXXXXXX" autoComplete="tel" /></div>
      <div><label className="label">Contraseña</label><input name="password" type="password" className="input" required autoComplete="current-password" /></div>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingText="Ingresando…">Ingresar</SubmitButton>
    </form>
  );
}
