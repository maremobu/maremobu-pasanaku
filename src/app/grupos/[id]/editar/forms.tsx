"use client";
import { useActionState } from "react";
import { deleteGroup, editGroup } from "@/app/actions/groups";
import { GroupForm, type GroupDefaults, type GroupLocks } from "@/components/group-form";
import { FormMessage, SubmitButton } from "@/components/form-bits";

export function EditGroupForm({ defaults, locks }: { defaults: GroupDefaults; locks: GroupLocks }) {
  return <GroupForm action={editGroup} defaults={defaults} locks={locks} submitLabel="Guardar cambios" pendingLabel="Guardando…" />;
}

export function DeleteGroupForm({ groupId }: { groupId: string }) {
  const [state, action] = useActionState(deleteGroup, undefined);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="groupId" value={groupId} />
      <label className="label" htmlFor="confirm">Para confirmar, escribe <strong>ELIMINAR</strong></label>
      <input id="confirm" name="confirm" className="input" autoComplete="off" autoCapitalize="characters" required />
      <FormMessage state={state} />
      <SubmitButton className="btn-danger w-full" pendingText="Eliminando…">Eliminar grupo para siempre</SubmitButton>
    </form>
  );
}
