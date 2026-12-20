"use client";
import { useState } from "react";

/** Campo de contraseña con "mostrar" y sin mayúscula automática del teclado del celular. */
export function PasswordInput({ name, label, autoComplete, minLength }: { name: string; label: string; autoComplete: string; minLength?: number }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label className="label">{label}</label>
      <div className="relative">
        <input name={name} type={show ? "text" : "password"} className="input pr-20" required minLength={minLength}
          autoComplete={autoComplete} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
        <button type="button" onClick={() => setShow((s) => !s)} className="absolute inset-y-0 right-2 my-auto h-8 rounded-lg px-2 text-xs font-semibold text-slate-600 hover:bg-slate-100">
          {show ? "Ocultar" : "Mostrar"}
        </button>
      </div>
      {minLength && <p className="hint">Mínimo {minLength} caracteres. Mezcla letras y números.</p>}
    </div>
  );
}
