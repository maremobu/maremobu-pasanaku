"use client";
import { useEffect, useState } from "react";

const STEP_MS = 4200;
const STEPS = [
  { title: "Crea tu grupo", text: "Define la cuota en Bs, cada cuánto se paga, los turnos y la multa por atraso." },
  { title: "Invita por WhatsApp", text: "Comparte un código o un enlace. Cada uno se registra con su foto y su CI." },
  { title: "Sorteo en vivo", text: "Reservas los números acordados (el #1 es tuyo) y la ruleta sortea el resto frente a todos." },
  { title: "Controla los pagos", text: "Efectivo o QR con comprobante. La app marca quién pagó, quién debe y aplica la multa." },
  { title: "Cobra con tu QR", text: "Al que le toca sube su QR, recibe el pozo y todos lo ven en el calendario." },
];
const d = (s: number) => ({ animationDelay: `${s}s` });
const PEOPLE = [["C", "Carla", "#d93636"], ["J", "Jorge", "#1f1f1f"], ["R", "Rosa", "#b42727"], ["L", "Luis", "#c2410c"], ["A", "Ana", "#3a3a3a"], ["S", "Sofía", "#7c2d12"]] as const;

function Avatar({ i, size = 28 }: { i: number; size?: number }) {
  const [l, , c] = PEOPLE[i % PEOPLE.length]!;
  return <span className="inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white" style={{ width: size, height: size, background: c, fontSize: size * 0.45 }}>{l}</span>;
}

/** Dibujo de un QR de ejemplo (no es un QR real). */
function qrCell(r: number, c: number) {
  const finder = (r0: number, c0: number) => {
    const y = r - r0, x = c - c0;
    if (y < 0 || x < 0 || y > 2 || x > 2) return null;
    return y === 1 && x === 1 ? true : y !== 1 || x !== 1;
  };
  const f = finder(0, 0) ?? finder(0, 8) ?? finder(8, 0);
  if (f !== null) return f;
  if (r === 3 || c === 3 || (r < 3 && c > 3 && c < 8 && r === 3) ) return false;
  return ((r * 7 + c * 13 + r * c) % 5) < 2;
}

function Scene({ step }: { step: number }) {
  if (step === 0) return (
    <div className="space-y-2.5">
      <p className="hiw-in text-sm font-extrabold">Nuevo pasanaku</p>
      {[["Nombre", "Pasanaku Familia"], ["Cuota", "Bs 500 cada mes"], ["Turnos", "8 participantes"], ["Multa", "Bs 20 tras 2 horas"]].map(([k, v], i) => (
        <div key={k} className="hiw-in rounded-xl border border-slate-200 bg-white px-3 py-2" style={d(0.2 + i * 0.45)}>
          <p className="text-[10px] font-semibold uppercase text-slate-400">{k}</p>
          <p className="text-sm font-semibold"><span className="hiw-type" style={d(0.35 + i * 0.45)}>{v}</span></p>
        </div>
      ))}
      <div className="hiw-pop rounded-xl bg-brand-600 py-2 text-center text-sm font-bold text-white" style={d(2.3)}>Crear grupo ✓</div>
    </div>
  );
  if (step === 1) return (
    <div className="space-y-3">
      <div className="hiw-in rounded-2xl bg-neutral-900 p-3 text-center text-white">
        <p className="text-[10px] uppercase tracking-widest text-neutral-400">Código del grupo</p>
        <p className="font-mono text-2xl font-extrabold tracking-[0.3em]">PK8M2X</p>
      </div>
      <div className="hiw-pop rounded-xl bg-[#25d366] py-2 text-center text-sm font-bold text-white" style={d(0.5)}>Invitar por WhatsApp</div>
      <p className="hiw-in text-xs font-semibold text-slate-500" style={d(0.9)}>Se unieron:</p>
      <div className="space-y-1.5">
        {[1, 2, 3, 4].map((i, k) => (
          <div key={i} className="hiw-in flex items-center gap-2 rounded-lg bg-white px-2 py-1.5 text-sm" style={d(1.1 + k * 0.5)}>
            <Avatar i={i} size={24} /><span className="font-semibold">{PEOPLE[i]![1]}</span>
            <span className="ml-auto rounded-full bg-emerald-50 px-2 text-[10px] font-bold text-emerald-700">CI ✓</span>
          </div>
        ))}
      </div>
    </div>
  );
  if (step === 2) {
    const segs = 6, seg = 360 / segs;
    return (
      <div className="flex flex-col items-center gap-3">
        <div className="hiw-in flex w-full items-center gap-2 rounded-lg bg-brand-50 px-2 py-1.5 text-sm"><span className="font-mono font-bold">#1</span><Avatar i={0} size={22} /><span className="font-semibold">Carla</span><span className="ml-auto text-[10px] uppercase text-slate-500">reservado</span></div>
        <div className="relative w-44">
          <div className="absolute left-1/2 top-[-4px] z-10 -translate-x-1/2 border-x-[9px] border-t-[16px] border-x-transparent border-t-orange-600" />
          <svg viewBox="-105 -105 210 210" className="hiw-spin w-full">
            <circle r="104" fill="#111" />
            {Array.from({ length: segs }, (_, i) => {
              const a0 = ((i * seg - 90) * Math.PI) / 180, a1 = (((i + 1) * seg - 90) * Math.PI) / 180;
              return (
                <g key={i}>
                  <path d={`M0 0 L${100 * Math.cos(a0)} ${100 * Math.sin(a0)} A100 100 0 0 1 ${100 * Math.cos(a1)} ${100 * Math.sin(a1)} Z`} fill={["#d93636", "#111", "#e8403f", "#3a3a3a", "#b42727", "#5a5a5a"][i]} stroke="#fff" strokeWidth="1" />
                  <text transform={`rotate(${(i + 0.5) * seg - 90}) translate(60 0)`} textAnchor="middle" dominantBaseline="middle" fill="#fff" fontSize="13" fontWeight="700">{["Jorge", "Rosa", "Luis", "Ana", "Sofía", "Marco"][i]}</text>
                </g>
              );
            })}
            <circle r="15" fill="#fff" stroke="#d93636" strokeWidth="3" />
          </svg>
        </div>
        <div className="hiw-pop flex items-center gap-2 rounded-2xl bg-neutral-900 px-4 py-2 text-white" style={d(2.6)}>
          <Avatar i={5} size={30} /><div><p className="text-[10px] font-semibold uppercase">Turno #2</p><p className="font-extrabold leading-tight">Sofía</p></div>
        </div>
      </div>
    );
  }
  if (step === 3) return (
    <div className="space-y-2">
      <div className="hiw-in flex items-baseline justify-between"><p className="text-sm font-extrabold">Ronda 2</p><p className="text-xs text-slate-500">vence hoy 20:00</p></div>
      {[[1, "Confirmado", "QR"], [2, "Confirmado", "Efectivo"], [3, "Multa Bs 20", "QR"], [4, "Debe", ""]].map(([i, st, m], k) => (
        <div key={k} className="hiw-in flex items-center gap-2 rounded-lg bg-white px-2 py-1.5 text-sm" style={d(0.3 + k * 0.45)}>
          <Avatar i={i as number} size={24} /><span className="font-semibold">{PEOPLE[i as number]![1]}</span>
          {m && <span className="text-[10px] text-slate-400">{m}</span>}
          <span className={`hiw-pop ml-auto rounded-full px-2 py-0.5 text-[10px] font-bold ${st === "Confirmado" ? "bg-emerald-50 text-emerald-700" : st === "Debe" ? "bg-slate-100 text-slate-500" : "bg-orange-50 text-orange-700"}`} style={d(0.8 + k * 0.45)}>{st as string}</span>
        </div>
      ))}
      <div className="hiw-in mt-1 rounded-xl bg-white p-2" style={d(2.2)}>
        <div className="flex justify-between text-xs font-semibold"><span>Recaudado</span><span>Bs 3.020 / 3.500</span></div>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100"><div className="hiw-bar h-full rounded-full bg-brand-600" style={{ animationDuration: "1.2s", animationDelay: "2.4s", maxWidth: "86%" }} /></div>
      </div>
      <div className="hiw-pop rounded-xl bg-[#25d366] py-1.5 text-center text-xs font-bold text-white" style={d(3)}>Recordar a Luis por WhatsApp</div>
    </div>
  );
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <p className="hiw-in text-sm font-extrabold">Te toca cobrar, Rosa</p>
      <div className="hiw-pop grid h-28 w-28 grid-cols-11 gap-0 rounded-xl border-4 border-neutral-900 bg-white p-1.5" style={d(0.3)}>
        {Array.from({ length: 121 }, (_, i) => <span key={i} className={qrCell(Math.floor(i / 11), i % 11) ? "bg-neutral-900" : ""} />)}
      </div>
      <p className="hiw-in text-xs text-slate-500" style={d(0.8)}>QR adjuntado para recibir el pozo</p>
      <div className="hiw-pop w-full rounded-2xl bg-emerald-600 px-3 py-2 text-white" style={d(1.4)}>
        <p className="text-[10px] font-semibold uppercase">Pozo entregado</p><p className="text-xl font-extrabold">Bs 3.500 ✓</p>
      </div>
      <div className="hiw-in flex w-full items-center gap-2 rounded-lg bg-white px-2 py-1.5 text-left text-xs" style={d(2)}>
        <span className="whitespace-nowrap rounded bg-brand-600 px-1.5 py-0.5 font-bold text-white">8 ENE</span><span>Próxima: <b>Luis</b> cobra la ronda 4</span>
      </div>
    </div>
  );
}

/** Animación de cómo funciona la app: avanza sola y también se puede tocar cada paso. */
export function HowItWorks({ big = false }: { big?: boolean }) {
  const [step, setStep] = useState(0);
  const [cycle, setCycle] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => { setStep((s) => (s + 1) % STEPS.length); setCycle((c) => c + 1); }, STEP_MS);
    return () => clearTimeout(t);
  }, [step, cycle]);
  const go = (i: number) => { setStep(i); setCycle((c) => c + 1); };

  return (
    <div className={`grid items-center gap-6 ${big ? "" : "md:grid-cols-[1fr_280px]"}`}>
      <ol className={`space-y-2 ${big ? "order-2" : "order-2 md:order-1"}`}>
        {STEPS.map((s, i) => (
          <li key={s.title}>
            <button type="button" onClick={() => go(i)}
              className={`w-full rounded-2xl px-4 py-3 text-left transition ${i === step ? "bg-white shadow-md ring-2 ring-brand-600" : "opacity-60 hover:opacity-100"} ${big && i !== step ? "hidden" : ""}`}>
              <span className="flex items-center gap-3">
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${i === step ? "bg-brand-600 text-white" : "bg-slate-200 text-slate-600"}`}>{i + 1}</span>
                <span><span className={`block font-bold ${big ? "text-xl" : ""}`}>{s.title}</span>
                  {(i === step) && <span className={`block text-slate-600 ${big ? "text-base" : "text-sm"}`}>{s.text}</span>}</span>
              </span>
              {i === step && <span className="mt-2 block h-1 overflow-hidden rounded-full bg-slate-100"><span key={cycle} className="hiw-bar block h-full bg-brand-600" style={{ animationDuration: `${STEP_MS}ms` }} /></span>}
            </button>
          </li>
        ))}
      </ol>
      <div className={`mx-auto w-[260px] ${big ? "order-1" : "order-1 md:order-2"}`}>
        <div className="rounded-[2.2rem] border-[10px] border-neutral-900 bg-slate-50 shadow-2xl">
          <div className="flex items-center justify-between rounded-t-[1.6rem] bg-white px-4 pb-2 pt-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/simbolo.png" alt="" className="h-6 w-auto" />
            <span className="text-[10px] font-bold text-brand-600">PASO {step + 1}/5</span>
          </div>
          <div key={cycle} className="h-[360px] overflow-hidden px-3 py-3"><Scene step={step} /></div>
        </div>
      </div>
    </div>
  );
}
