/** Logotipo oficial MAREMOBU (public/brand/logo.png, 720×393). */
export const LOGO_SRC = "/brand/logo.png";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={LOGO_SRC} alt="MAREMOBU" width={72} height={39} className={compact ? "h-14 w-auto" : "h-10 w-auto"} />
      {!compact && (
        <span className="hidden leading-tight sm:block">
          <span className="block text-sm font-extrabold tracking-wide text-neutral-900">MAREMOBU</span>
          <span className="block text-[11px] font-semibold tracking-[0.18em] text-brand-600">PASANAKU BOLIVIA</span>
        </span>
      )}
    </span>
  );
}
