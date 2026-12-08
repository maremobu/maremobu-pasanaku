"use client";
import { useActionState } from "react";
import { updateProfile } from "@/app/actions/auth";
import { FormMessage, SubmitButton } from "@/components/form-bits";
import { ImageInput } from "@/components/image-input";
import { CiFields } from "@/components/ci-fields";

export function ProfileForm(p: { name: string; email: string | null; photoUrl: string | null; ciLocked: boolean; ciNumber: string | null; ciExtension: string | null }) {
  const [state, action] = useActionState(updateProfile, undefined);
  return (
    <form action={action} className="card space-y-4">
      <div><label className="label">Nombre completo</label><input name="name" className="input" defaultValue={p.name} required /></div>
      <div><label className="label">Correo</label><input name="email" type="email" className="input" defaultValue={p.email ?? ""} /></div>
      <ImageInput name="photo" label="Foto" capture="user" maxSide={640} initialUrl={p.photoUrl} />
      {p.ciLocked ? <p className="text-sm text-brand-700">Tu CI ya está verificado.</p> : <CiFields defaults={p} />}
      <FormMessage state={state} />
      <SubmitButton>Guardar</SubmitButton>
    </form>
  );
}
