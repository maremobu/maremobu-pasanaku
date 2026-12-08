"use client";
import { useActionState } from "react";
import { login } from "@/app/actions/auth";
import Link from "next/link";
import { FormMessage, SubmitButton } from "@/components/form-bits";
import { PasswordInput } from "@/components/password-input";

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(login, undefined);
  return (
    <form action={action} className="card space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <div><label className="label">Celular</label><input name="phone" className="input" required inputMode="tel" placeholder="7XXXXXXX" autoComplete="tel" /></div>
      <PasswordInput name="password" label="Contraseña" autoComplete="current-password" />
      <p className="text-right text-sm"><Link href="/recuperar" className="font-semibold text-brand-700">¿Olvidaste tu contraseña?</Link></p>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingText="Ingresando…">Ingresar</SubmitButton>
    </form>
  );
}
