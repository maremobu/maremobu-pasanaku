"use client";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="card mx-auto max-w-md space-y-3 text-center">
      <h1 className="h2">Algo salió mal</h1>
      <p className="text-sm text-slate-600">No se pudo completar la acción. Revisa los datos e inténtalo otra vez.</p>
      <button onClick={reset} className="btn-primary">Reintentar</button>
    </div>
  );
}
