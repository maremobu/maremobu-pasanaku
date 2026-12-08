"use client";
import { useActionState } from "react";
import { reserveTurn } from "@/app/actions/groups";

type M = { id: string; name: string; turnNumber: number | null; reserved: boolean };

function Row({ groupId, m, slots, takenByOthers }: { groupId: string; m: M; slots: number; takenByOthers: Set<number> }) {
  const [state, action, pending] = useActionState(reserveTurn, undefined);
  const drawn = m.turnNumber !== null && !m.reserved;
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 py-2">
      <span className="font-medium">{m.name}</span>
      {drawn ? (
        <span className="badge bg-purple-100 text-purple-800">#{m.turnNumber} por ruleta</span>
      ) : (
        <form action={action}>
          <input type="hidden" name="groupId" value={groupId} />
          <input type="hidden" name="membershipId" value={m.id} />
          <select name="turnNumber" className="input w-40 py-1.5" defaultValue={m.turnNumber ?? ""} disabled={pending}
            onChange={(e) => e.currentTarget.form?.requestSubmit()}>
            <option value="">🎡 A la ruleta</option>
            {Array.from({ length: slots }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n} disabled={takenByOthers.has(n)}>Turno #{n}{takenByOthers.has(n) ? " (ocupado)" : ""}</option>
            ))}
          </select>
        </form>
      )}
      {state?.error && <p className="w-full text-xs text-alert-600">{state.error}</p>}
    </li>
  );
}

export function ReservationTable({ groupId, slots, members }: { groupId: string; slots: number; members: M[] }) {
  return (
    <ul className="divide-y text-sm">
      {members.map((m) => {
        const taken = new Set(members.filter((x) => x.id !== m.id && x.turnNumber !== null).map((x) => x.turnNumber!));
        return <Row key={`${m.id}-${m.turnNumber}`} groupId={groupId} m={m} slots={slots} takenByOthers={taken} />;
      })}
    </ul>
  );
}
