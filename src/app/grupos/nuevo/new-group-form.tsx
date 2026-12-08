"use client";
import { useActionState } from "react";
import { createGroup } from "@/app/actions/groups";
import { FormMessage, SubmitButton } from "@/components/form-bits";
import { UnitSelect } from "@/components/unit-select";

export function NewGroupForm() {
  const [state, action] = useActionState(createGroup, undefined);
  return (
    <form action={action} className="space-y-5">
      <section className="card space-y-4">
        <h2 className="h2">Datos del grupo</h2>
        <div><label className="label">Nombre *</label><input name="name" className="input" required placeholder="Pasanaku de la familia" /></div>
        <div><label className="label">Descripción</label><textarea name="description" className="input" rows={2} placeholder="Reglas o notas para el grupo" /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label">Cuota por ronda (Bs) *</label><input name="contributionAmount" type="number" min="1" step="0.01" className="input" required /></div>
          <div><label className="label">Número de participantes *</label><input name="slots" type="number" min="2" max="100" className="input" required defaultValue={10} /><p className="hint">Incluyéndote. Es también el número de turnos.</p></div>
        </div>
        <div>
          <label className="label">Frecuencia de las rondas *</label>
          <div className="grid grid-cols-[110px_1fr] gap-2">
            <input name="frequencyValue" type="number" min="1" className="input" defaultValue={1} required />
            <UnitSelect name="frequencyUnit" defaultValue="SEMANAS" />
          </div>
        </div>
        <div><label className="label">Fecha y hora del primer pago</label><input name="startAt" type="datetime-local" className="input" /><p className="hint">Hora de Bolivia. Puedes definirla después del sorteo.</p></div>
      </section>

      <section className="card space-y-4">
        <h2 className="h2">Moras</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label">Multa por atraso (Bs)</label><input name="lateFeeAmount" type="number" min="0" step="0.01" className="input" defaultValue={0} /></div>
          <div>
            <label className="label">Tolerancia antes de la multa</label>
            <div className="grid grid-cols-[90px_1fr] gap-2">
              <input name="graceValue" type="number" min="0" className="input" defaultValue={0} />
              <UnitSelect name="graceUnit" defaultValue="HORAS" />
            </div>
          </div>
        </div>
      </section>

      <section className="card space-y-4">
        <h2 className="h2">Ingreso de participantes</h2>
        <div>
          <label className="label">¿Cómo se unen?</label>
          <select name="joinMode" className="input" defaultValue="AMBOS">
            <option value="AMBOS">Con código del grupo o invitación personal</option>
            <option value="CODIGO">Solo con código del grupo</option>
            <option value="INVITACION">Solo con invitación personal (enlace de un solo uso)</option>
          </select>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="requireCi" className="h-4 w-4" /> Exigir CI verificado para unirse</label>
        <div><label className="label">Confianza mínima (0–100)</label><input name="minTrustScore" type="number" min="0" max="100" className="input" defaultValue={0} /><p className="hint">Las personas nuevas empiezan con 70.</p></div>
      </section>

      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingText="Creando…">Crear pasanaku</SubmitButton>
    </form>
  );
}
