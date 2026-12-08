"use client";
import { useActionState } from "react";
import { createInvitation } from "@/app/actions/groups";
import { FormMessage, SubmitButton } from "@/components/form-bits";

export function InvitationCreator({ groupId }: { groupId: string }) {
  const [state, action] = useActionState(createInvitation, undefined);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="groupId" value={groupId} />
      <div className="flex gap-2">
        <input name="label" className="input" placeholder="Nombre de la persona (opcional)" />
        <SubmitButton pendingText="…">Crear</SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}
