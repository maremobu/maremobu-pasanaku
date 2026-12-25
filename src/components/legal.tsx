/** Formato común de las páginas legales. */
export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <article className="mx-auto max-w-2xl space-y-4 text-sm leading-relaxed text-slate-700 [&_h2]:pt-3 [&_h2]:text-base [&_h2]:font-bold [&_h2]:text-slate-900 [&_li]:ml-5 [&_li]:list-disc">
      <h1 className="h1">{title}</h1>
      <p className="text-xs text-slate-500">Última actualización: {updated}</p>
      {children}
    </article>
  );
}
