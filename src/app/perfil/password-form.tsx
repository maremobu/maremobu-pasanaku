"use client";
import { useActionState } from "react";
import { changePassword } from "@/app/actions/recovery";
import { FormMessage, SubmitButton } from "@/components/form-bits";
import { PasswordInput } from "@/components/password-input";

export function PasswordForm() {
  const [state, action] = useActionState(changePassword, undefined);
  return (
    <form action={action} className="card space-y-4">
      <h2 className="h2">Cambiar contraseña</h2>
      <PasswordInput name="current" label="Contraseña actual" autoComplete="current-password" />
      <PasswordInput name="password" label="Contraseña nueva" autoComplete="new-password" minLength={6} />
      <FormMessage state={state} />
      <SubmitButton>Cambiar contraseña</SubmitButton>
    </form>
  );
}
