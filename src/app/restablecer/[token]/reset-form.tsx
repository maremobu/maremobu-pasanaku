"use client";
import { useActionState, useState } from "react";
import { resetPassword } from "@/app/actions/recovery";
import { FormMessage, SubmitButton } from "@/components/form-bits";

export function ResetForm({ token }: { token: string }) {
  const [state, action] = useActionState(resetPassword, undefined);
  const [show, setShow] = useState(false);
  return (
    <form action={action} className="card space-y-4">
      <input type="hidden" name="token" value={token} />
      <div><label className="label">Nueva contraseña</label><input name="password" type={show ? "text" : "password"} className="input" required minLength={8} autoComplete="new-password" autoCapitalize="none" /><p className="hint">Mínimo 8 caracteres.</p></div>
      <div><label className="label">Repítela</label><input name="confirm" type={show ? "text" : "password"} className="input" required minLength={8} autoComplete="new-password" autoCapitalize="none" /></div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Mostrar contraseña</label>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingText="Guardando…">Guardar y entrar</SubmitButton>
    </form>
  );
}
