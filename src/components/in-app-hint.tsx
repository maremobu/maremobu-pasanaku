"use client";
import { useEffect, useState } from "react";

/** Aviso dentro de Facebook, Instagram o TikTok: ahí no se puede instalar la app. */
export function InAppHint() {
  const [app, setApp] = useState<string | null>(null);
  useEffect(() => {
    if (sessionStorage.getItem("mp_iab_ok")) return;
    const ua = navigator.userAgent;
    const name = /Instagram/i.test(ua) ? "Instagram" : /FBAN|FBAV|FB_IAB|FBIOS/i.test(ua) ? "Facebook" : /TikTok|musical_ly|Bytedance/i.test(ua) ? "TikTok" : null;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setApp(name);
  }, []);
  if (!app) return null;
  const ios = typeof navigator !== "undefined" && /iPhone|iPad/i.test(navigator.userAgent);
  return (
    <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs text-amber-900">
      Estás viendo la app dentro de {app}. Para <strong>instalarla en tu celular</strong>, toca <strong>⋯</strong> y elige{" "}
      <strong>«Abrir en {ios ? "Safari" : "el navegador"}»</strong>.{" "}
      <button className="underline" onClick={() => { sessionStorage.setItem("mp_iab_ok", "1"); setApp(null); }}>Entendido</button>
    </div>
  );
}
