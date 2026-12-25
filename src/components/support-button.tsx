"use client";
import { usePathname } from "next/navigation";
import { SOURCE_COOKIE, sourceLabel } from "@/lib/source";

const PAGE: [RegExp, string][] = [
  [/^\/$/, "página de inicio"], [/^\/registro/, "crear cuenta"], [/^\/ingresar/, "ingresar"], [/^\/recuperar|^\/restablecer/, "recuperar cuenta"],
  [/^\/unirse/, "unirme a un grupo"], [/^\/panel/, "mis grupos"], [/^\/grupos\/nuevo/, "crear grupo"], [/\/sorteo/, "sorteo"],
  [/\/rondas/, "rondas y pagos"], [/^\/grupos\//, "mi grupo"], [/^\/suscripcion/, "suscripción"], [/^\/perfil/, "mi perfil"],
  [/^\/privacidad|^\/terminos/, "información legal"],
];

/** Botón de WhatsApp a soporte con un mensaje que ya dice de dónde escribe la persona. */
export function SupportButton({ number, className, children }: { number: string; className?: string; children?: React.ReactNode }) {
  const path = usePathname() ?? "/";
  const onClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const src = document.cookie.match(new RegExp(`(?:^|; )${SOURCE_COOKIE}=([^;]*)`))?.[1];
    const page = PAGE.find(([re]) => re.test(path))?.[1] ?? path;
    const via = src ? decodeURIComponent(src) : "";
    const llegue = via && !via.startsWith("directo") ? ` Conocí la app por ${sourceLabel(via)}.` : "";
    const text = `Hola MAREMOBU 👋 Te escribo desde la app Pasanaku (sección: ${page}).${llegue}\nMi consulta es: `;
    e.currentTarget.href = `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
  };
  return (
    <a href={`https://wa.me/${number}`} target="_blank" rel="noopener" onClick={onClick} className={className ?? "font-semibold text-emerald-700 underline"}>
      {children ?? "Soporte por WhatsApp"}
    </a>
  );
}
