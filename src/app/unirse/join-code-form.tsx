"use client";
import { useActionState } from "react";
import { joinByCode } from "@/app/actions/groups";
import { FormMessage, SubmitButton } from "@/components/form-bits";

export function JoinCodeForm({ code }: { code?: string }) {
  const [state, action] = useActionState(joinByCode, undefined);
  return (
    <form action={action} className="card space-y-4">
      <div>
        <label className="label">Código del grupo</label>
        <input name="code" className="input text-center text-2xl font-bold uppercase tracking-[0.3em]" maxLength={6} defaultValue={code} required />
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingText="Uniéndome…">Unirme</SubmitButton>
    </form>
  );
}
