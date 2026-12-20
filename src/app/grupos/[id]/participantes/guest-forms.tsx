"use client";
import { useActionState } from "react";
import { addGuests, updateGuest } from "@/app/actions/groups";
import { FormMessage, SubmitButton } from "@/components/form-bits";

/** El organizador anota participantes sin cuenta: uno por línea, "Nombre, celular". */
export function GuestAdder({ groupId, free }: { groupId: string; free: number }) {
  const [state, action] = useActionState(addGuests, undefined);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="groupId" value={groupId} />
      <label className="label" htmlFor="guests">Uno por línea: nombre y celular (el celular es opcional)</label>
      <textarea id="guests" name="guests" rows={5} className="input font-mono text-sm" required disabled={free === 0}
        placeholder={"Juan Quispe, 71234567\nFausto Morales, 76543210\nTania Alcobar"} />
      {free > 0
        ? <p className="hint">Quedan {free} cupo(s). Con su celular podrás enviarles recordatorios por WhatsApp con un toque.</p>
        : <p className="text-sm font-semibold text-yellow-800">El grupo está completo. Aumenta los turnos en «Editar» si quieres anotar más.</p>}
      <FormMessage state={state} />
      {free > 0 && <SubmitButton pendingText="Anotando…">Anotar participantes</SubmitButton>}
    </form>
  );
}

export function GuestEditor({ membershipId, name, phone }: { membershipId: string; name: string; phone: string }) {
  const [state, action] = useActionState(updateGuest, undefined);
  return (
    <form action={action} className="space-y-2 pt-2">
      <input type="hidden" name="membershipId" value={membershipId} />
      <input name="name" className="input" defaultValue={name} required minLength={3} maxLength={80} aria-label="Nombre" />
      <input name="phone" className="input" defaultValue={phone} inputMode="tel" placeholder="Celular (opcional)" aria-label="Celular" />
      <FormMessage state={state} />
      <SubmitButton pendingText="…">Guardar</SubmitButton>
    </form>
  );
}
