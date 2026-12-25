"use client";
import { useActionState } from "react";
import { register } from "@/app/actions/auth";
import { FormMessage, SubmitButton } from "@/components/form-bits";
import { ImageInput } from "@/components/image-input";
import { CiFields } from "@/components/ci-fields";
import { PasswordInput } from "@/components/password-input";
import Link from "next/link";

export function RegisterForm({ next }: { next?: string }) {
  const [state, action] = useActionState(register, undefined);
  return (
    <form action={action} className="card space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <div><label className="label">Nombre completo *</label><input name="name" className="input" required autoComplete="name" /></div>
      <div><label className="label">Celular *</label><input name="phone" className="input" required inputMode="tel" placeholder="7XXXXXXX" autoComplete="tel" /><p className="hint">Se usa para ingresar y para los recordatorios por WhatsApp.</p></div>
      <div><label className="label">Correo</label><input name="email" type="email" className="input" autoComplete="email" autoCapitalize="none" /><p className="hint">Recomendado: sirve para recuperar tu cuenta si olvidas la contraseña.</p></div>
      <PasswordInput name="password" label="Contraseña *" autoComplete="new-password" minLength={8} />
      <ImageInput name="photo" label="Tu foto" required capture="user" maxSide={640} hint="Una foto de tu rostro, clara y de frente." />
      <details className="rounded-xl border border-slate-200 p-3">
        <summary className="cursor-pointer text-sm font-semibold text-slate-700">Agregar mi carnet de identidad (opcional)</summary>
        <p className="mt-2 text-xs text-slate-500">Puedes hacerlo después desde «Mi perfil». Solo lo piden algunos grupos.</p>
        <div className="mt-3"><CiFields /></div>
      </details>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingText="Creando cuenta…">Crear cuenta</SubmitButton>
      <p className="text-center text-xs text-slate-500">
        Al crear tu cuenta aceptas los <Link href="/terminos" className="underline" target="_blank">Términos de uso</Link> y la{" "}
        <Link href="/privacidad" className="underline" target="_blank">Política de privacidad</Link>.
      </p>
    </form>
  );
}
