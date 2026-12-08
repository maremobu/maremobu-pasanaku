/** Cambia LOGO_SRC por el logotipo oficial (por ejemplo /brand/logo.png). */
export const LOGO_SRC = "/brand/logo.svg";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={LOGO_SRC} alt="MAREMOBU" className="h-9 w-9" />
      {!compact && (
        <span className="leading-tight">
          <span className="block text-sm font-extrabold tracking-wide text-brand-700">MAREMOBU</span>
          <span className="block text-[11px] font-semibold tracking-[0.18em] text-slate-500">PASANAKU BOLIVIA</span>
        </span>
      )}
    </span>
  );
}
