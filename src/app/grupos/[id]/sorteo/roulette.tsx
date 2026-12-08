"use client";
/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { spinRoulette } from "@/app/actions/groups";

type Member = { id: string; name: string; photo: string | null; turnNumber: number | null; reserved: boolean };
type DrawState = {
  status: string; slots: number; members: Member[];
  lastEvent: { id: string; turnNumber: number; membershipId: string; candidates: string[]; randomValue: string } | null;
};

const COLORS = ["#0b6e3f", "#f6cf2b", "#138a4f", "#c8102e", "#075632", "#e8b900"];
const SPIN_MS = 5200;

export function Roulette({ groupId, canSpin }: { groupId: string; canSpin: boolean }) {
  const router = useRouter();
  const [state, setState] = useState<DrawState | null>(null);
  const [wheel, setWheel] = useState<Member[]>([]); // segmentos mostrados
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<{ name: string; photo: string | null; turn: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const seen = useRef<string | null | undefined>(undefined);
  const spinningRef = useRef(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/grupos/${groupId}/sorteo`, { cache: "no-store" });
    if (!res.ok) return;
    const data: DrawState = await res.json();
    setState(data);
    const lastId = data.lastEvent?.id ?? null;
    const byId = new Map(data.members.map((m) => [m.id, m]));

    if (seen.current === undefined) {
      // Primera carga: no animamos lo que ya pasó.
      seen.current = lastId;
      setWheel(data.members.filter((m) => m.turnNumber === null));
      return;
    }
    if (lastId && lastId !== seen.current && !spinningRef.current) {
      seen.current = lastId;
      const ev = data.lastEvent!;
      const segs = ev.candidates.map((id) => byId.get(id)).filter((m): m is Member => !!m);
      const idx = segs.findIndex((m) => m.id === ev.membershipId);
      setWheel(segs);
      setWinner(null);
      spinningRef.current = true;
      setSpinning(true);
      const seg = 360 / segs.length;
      const center = idx * seg + seg / 2;
      const jitter = (Math.random() - 0.5) * seg * 0.6;
      setRotation((r) => {
        const base = Math.ceil(r / 360) * 360;
        return base + 360 * 6 + (360 - center) + jitter;
      });
      setTimeout(() => {
        const w = byId.get(ev.membershipId)!;
        setWinner({ name: w.name, photo: w.photo, turn: ev.turnNumber });
        spinningRef.current = false;
        setSpinning(false);
        router.refresh();
      }, SPIN_MS + 200);
    } else if (!spinningRef.current) {
      seen.current = lastId;
      // Tras un giro dejamos la ruleta quieta mostrando al ganador; si no, reflejamos a los pendientes.
      if (!winner) setWheel(data.members.filter((m) => m.turnNumber === null));
    }
  }, [groupId, router, winner]);

  useEffect(() => {
    const first = setTimeout(load, 0);
    const t = setInterval(load, 1500);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [load]);

  function spin() {
    setError(null);
    startTransition(async () => {
      const r = await spinRoulette(groupId);
      if (r?.error) setError(r.error);
      await load();
    });
  }

  if (!state) return <p className="text-sm text-slate-500">Cargando ruleta…</p>;
  const pendingMembers = state.members.filter((m) => m.turnNumber === null);
  const assigned = [...state.members].filter((m) => m.turnNumber !== null).sort((a, b) => a.turnNumber! - b.turnNumber!);
  const used = new Set(assigned.map((m) => m.turnNumber));
  const nextTurn = Array.from({ length: state.slots }, (_, i) => i + 1).find((n) => !used.has(n));
  const segs = wheel.length ? wheel : pendingMembers;
  const seg = segs.length ? 360 / segs.length : 360;

  return (
    <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_260px]">
      <div className="flex flex-col items-center gap-4">
        <div className="relative w-full max-w-[340px]">
          <div className="absolute left-1/2 top-[-6px] z-10 -translate-x-1/2 border-x-[14px] border-t-[26px] border-x-transparent border-t-alert-600 drop-shadow" />
          <svg viewBox="-110 -110 220 220" className="w-full drop-shadow-lg"
            style={{ transform: `rotate(${rotation}deg)`, transition: spinning ? `transform ${SPIN_MS}ms cubic-bezier(0.17, 0.67, 0.12, 0.99)` : "none" }}>
            <circle r="106" fill="#042d1b" />
            {segs.length === 1 ? (
              <g><circle r="100" fill={COLORS[0]} /><text y="5" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="700">{segs[0]!.name.split(" ")[0]}</text></g>
            ) : segs.map((m, i) => {
              const a0 = ((i * seg - 90) * Math.PI) / 180;
              const a1 = (((i + 1) * seg - 90) * Math.PI) / 180;
              const large = seg > 180 ? 1 : 0;
              const mid = ((i + 0.5) * seg - 90);
              const color = COLORS[i % COLORS.length]!;
              const light = color === "#f6cf2b" || color === "#e8b900";
              return (
                <g key={m.id}>
                  <path d={`M0 0 L${100 * Math.cos(a0)} ${100 * Math.sin(a0)} A100 100 0 ${large} 1 ${100 * Math.cos(a1)} ${100 * Math.sin(a1)} Z`} fill={color} stroke="#fff" strokeWidth="0.8" />
                  <text transform={`rotate(${mid}) translate(58 0)`} textAnchor="middle" dominantBaseline="middle"
                    fill={light ? "#042d1b" : "#fff"} fontSize={segs.length > 14 ? 6 : 8.5} fontWeight="700">
                    {m.name.split(" ")[0]!.slice(0, 12)}
                  </text>
                </g>
              );
            })}
            <circle r="14" fill="#fff" stroke="#0b6e3f" strokeWidth="3" />
          </svg>
        </div>

        {winner && !spinning && (
          <div className="flex items-center gap-3 rounded-2xl bg-gold-400 px-5 py-3 text-brand-900 shadow">
            {winner.photo ? <img src={winner.photo} alt="" className="h-12 w-12 rounded-full object-cover" /> : null}
            <div><p className="text-xs font-semibold uppercase">Turno #{winner.turn}</p><p className="text-lg font-extrabold">{winner.name}</p></div>
          </div>
        )}

        {canSpin && state.status === "SORTEO" && nextTurn && pendingMembers.length > 0 && (
          <button onClick={spin} disabled={pending || spinning} className="btn-gold px-8 py-3 text-base">
            {spinning ? "Girando…" : pending ? "…" : `Girar por el turno #${nextTurn}`}
          </button>
        )}
        {!canSpin && pendingMembers.length > 0 && <p className="text-sm text-slate-500">Esperando que el organizador gire…</p>}
        {pendingMembers.length === 0 && <p className="font-semibold text-brand-700">¡Todos los turnos están asignados!</p>}
        {error && <p className="text-sm text-alert-600">{error}</p>}
      </div>

      <ol className="space-y-1 text-sm">
        {Array.from({ length: state.slots }, (_, i) => i + 1).map((n) => {
          const m = assigned.find((x) => x.turnNumber === n);
          return (
            <li key={n} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 ${m ? "bg-brand-50" : "bg-slate-100 text-slate-400"}`}>
              <span className="w-8 font-mono font-bold">#{n}</span>
              {m ? (
                <>
                  {m.photo ? <img src={m.photo} alt="" className="h-6 w-6 rounded-full object-cover" /> : null}
                  <span className="truncate">{m.name}</span>
                  {m.reserved && <span className="ml-auto text-[10px] uppercase text-slate-500">reservado</span>}
                </>
              ) : <span>—</span>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
