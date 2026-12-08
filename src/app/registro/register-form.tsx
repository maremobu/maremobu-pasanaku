"use client";
import { useActionState } from "react";
import { register } from "@/app/actions/auth";
import { FormMessage, SubmitButton } from "@/components/form-bits";
import { ImageInput } from "@/components/image-input";
import { CiFields } from "@/components/ci-fields";

export function RegisterForm({ next }: { next?: string }) {
  const [state, action] = useActionState(register, undefined);
  return (
    <form action={action} className="card space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <div><label className="label">Nombre completo *</label><input name="name" className="input" required autoComplete="name" /></div>
      <div><label className="label">Celular *</label><input name="phone" className="input" required inputMode="tel" placeholder="7XXXXXXX" autoComplete="tel" /><p className="hint">Se usa para ingresar y para los recordatorios por WhatsApp.</p></div>
      <div><label className="label">Correo (opcional)</label><input name="email" type="email" className="input" autoComplete="email" /></div>
      <div><label className="label">Contraseña *</label><input name="password" type="password" className="input" required minLength={6} autoComplete="new-password" /></div>
      <ImageInput name="photo" label="Tu foto" required capture="user" maxSide={640} hint="Una foto de tu rostro, clara y de frente." />
      <CiFields />
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingText="Creando cuenta…">Crear cuenta</SubmitButton>
    </form>
  );
}
