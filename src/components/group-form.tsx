"use client";
import { useActionState } from "react";
import { FormMessage, SubmitButton, type ActionState } from "@/components/form-bits";
import { UnitSelect } from "@/components/unit-select";

export type GroupDefaults = {
  id?: string;
  name: string; description: string; contributionAmount: string; slots: number;
  frequencyValue: number; frequencyUnit: string; startAt: string;
  lateFeeAmount: string; graceValue: number; graceUnit: string;
  joinMode: string; requireCi: boolean; minTrustScore: number;
};

/** Qué se puede cambiar según la etapa del grupo (el servidor vuelve a verificarlo). */
export type GroupLocks = { slots?: string; amount?: string; schedule?: string; rules?: string; join?: string; minSlots?: number };

const NEW: GroupDefaults = {
  name: "", description: "", contributionAmount: "", slots: 10, frequencyValue: 1, frequencyUnit: "SEMANAS", startAt: "",
  lateFeeAmount: "0", graceValue: 0, graceUnit: "HORAS", joinMode: "AMBOS", requireCi: false, minTrustScore: 0,
};

function Locked({ why }: { why?: string }) {
  return why ? <p className="hint text-yellow-800">🔒 {why}</p> : null;
}

export function GroupForm({ action, defaults = NEW, locks = {}, submitLabel, pendingLabel }: {
  action: (s: ActionState, f: FormData) => Promise<ActionState>;
  defaults?: GroupDefaults; locks?: GroupLocks; submitLabel: string; pendingLabel: string;
}) {
  const [state, formAction] = useActionState(action, undefined);
  const d = defaults;
  return (
    <form action={formAction} className="space-y-5">
      {d.id && <input type="hidden" name="groupId" value={d.id} />}
      <section className="card space-y-4">
        <h2 className="h2">Datos del grupo</h2>
        <div><label className="label">Nombre *</label><input name="name" className="input" required minLength={3} maxLength={80} defaultValue={d.name} placeholder="Pasanaku de la familia" /></div>
        <div><label className="label">Descripción</label><textarea name="description" className="input" rows={2} maxLength={1000} defaultValue={d.description} placeholder="Reglas o notas para el grupo" /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Cuota por ronda (Bs) *</label>
            <input name="contributionAmount" type="number" min="1" step="0.01" className="input" required defaultValue={d.contributionAmount} disabled={!!locks.amount} />
            <Locked why={locks.amount} />
          </div>
          <div>
            <label className="label">Número de participantes *</label>
            <input name="slots" type="number" min={locks.minSlots ?? 2} max="100" className="input" required defaultValue={d.slots} disabled={!!locks.slots} />
            {locks.slots ? <Locked why={locks.slots} /> : <p className="hint">Incluyéndote. Es también el número de turnos.{locks.minSlots && locks.minSlots > 2 ? ` Ya hay ${locks.minSlots} inscritos.` : ""}</p>}
          </div>
        </div>
        <div>
          <label className="label">Frecuencia de las rondas *</label>
          <div className="grid grid-cols-[110px_1fr] gap-2">
            <input name="frequencyValue" type="number" min="1" className="input" defaultValue={d.frequencyValue} required disabled={!!locks.schedule} />
            {locks.schedule ? <input className="input" disabled value={d.frequencyUnit.toLowerCase()} /> : <UnitSelect name="frequencyUnit" defaultValue={d.frequencyUnit} />}
          </div>
        </div>
        <div>
          <label className="label">Fecha y hora del primer pago</label>
          <input name="startAt" type="datetime-local" className="input" defaultValue={d.startAt} disabled={!!locks.schedule} />
          {locks.schedule ? <Locked why={locks.schedule} /> : <p className="hint">Hora de Bolivia.{d.id ? " Si el pasanaku ya empezó, se recalculan las fechas de las rondas que faltan." : " Puedes definirla después del sorteo."}</p>}
        </div>
      </section>

      <section className="card space-y-4">
        <h2 className="h2">Moras</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label">Multa por atraso (Bs)</label><input name="lateFeeAmount" type="number" min="0" step="0.01" className="input" defaultValue={d.lateFeeAmount} disabled={!!locks.rules} /></div>
          <div>
            <label className="label">Tolerancia antes de la multa</label>
            <div className="grid grid-cols-[90px_1fr] gap-2">
              <input name="graceValue" type="number" min="0" className="input" defaultValue={d.graceValue} disabled={!!locks.rules} />
              {locks.rules ? <input className="input" disabled value={d.graceUnit.toLowerCase()} /> : <UnitSelect name="graceUnit" defaultValue={d.graceUnit} />}
            </div>
          </div>
        </div>
        <Locked why={locks.rules} />
      </section>

      {!locks.join && (
        <section className="card space-y-4">
          <h2 className="h2">Ingreso de participantes</h2>
          <div>
            <label className="label">¿Cómo se unen los que usan la app?</label>
            <select name="joinMode" className="input" defaultValue={d.joinMode}>
              <option value="AMBOS">Con código del grupo o invitación personal</option>
              <option value="CODIGO">Solo con código del grupo</option>
              <option value="INVITACION">Solo con invitación personal (enlace de un solo uso)</option>
            </select>
            <p className="hint">Además, siempre puedes anotar participantes a mano (sin cuenta) en la pestaña Participantes.</p>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="requireCi" className="h-4 w-4" defaultChecked={d.requireCi} /> Exigir CI (tú lo revisas antes del sorteo; vale solo en este grupo)</label>
          <div><label className="label">Confianza mínima (0–100)</label><input name="minTrustScore" type="number" min="0" max="100" className="input" defaultValue={d.minTrustScore} /><p className="hint">Las personas nuevas empiezan con 70.</p></div>
        </section>
      )}

      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingText={pendingLabel}>{submitLabel}</SubmitButton>
    </form>
  );
}
