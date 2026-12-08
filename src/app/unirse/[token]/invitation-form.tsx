"use client";
import { useActionState } from "react";
import { joinByInvitation } from "@/app/actions/groups";
import { FormMessage, SubmitButton } from "@/components/form-bits";

export function InvitationForm({ token }: { token: string }) {
  const [state, action] = useActionState(joinByInvitation, undefined);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="token" value={token} />
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingText="Uniéndome…">Aceptar y unirme</SubmitButton>
    </form>
  );
}
