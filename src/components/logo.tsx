/** Logotipo de la app: símbolo P-dragón (public/brand/simbolo.png, 280×360) + nombre. */
export const LOGO_SRC = "/brand/simbolo.png";

export function Logo({ compact = false }: { compact?: boolean }) {
  if (compact) {
    // Versión grande para portadas: símbolo con el slogan debajo
    return (
      <span className="inline-flex flex-col items-center gap-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={LOGO_SRC} alt="PASANAKU BOLIVIANO" width={280} height={360} className="h-24 w-auto" />
        <span className="text-sm font-black tracking-[0.12em] text-neutral-900">PASANAKU <span className="text-brand-600">BOLIVIANO</span></span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={LOGO_SRC} alt="PASANAKU BOLIVIANO" width={280} height={360} className="h-10 w-auto" />
      <span className="leading-tight">
        <span className="block text-base font-black tracking-wide text-neutral-900">PASANAKU</span>
        <span className="block text-[10px] font-bold tracking-[0.2em] text-brand-600">BOLIVIANO</span>
      </span>
    </span>
  );
}
