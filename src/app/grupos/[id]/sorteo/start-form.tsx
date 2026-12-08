"use client";
import { useActionState } from "react";
import { startPasanaku } from "@/app/actions/groups";
import { FormMessage, SubmitButton } from "@/components/form-bits";

export function StartForm({ groupId, defaultStart }: { groupId: string; defaultStart: string }) {
  const [state, action] = useActionState(startPasanaku, undefined);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="groupId" value={groupId} />
      <div>
        <label className="label">Fecha y hora límite del primer pago (hora de Bolivia)</label>
        <input type="datetime-local" name="startAt" className="input" defaultValue={defaultStart} required />
        <p className="hint">Las siguientes rondas se calculan con la frecuencia del grupo.</p>
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingText="Generando rondas…">Iniciar pasanaku</SubmitButton>
    </form>
  );
}
