import Link from "next/link";
export default function NotFound() {
  return (
    <div className="card mx-auto max-w-md space-y-3 text-center">
      <h1 className="h2">No encontrado</h1>
      <p className="text-sm text-slate-600">La página no existe o no tienes acceso.</p>
      <Link href="/panel" className="btn-primary">Ir a mis grupos</Link>
    </div>
  );
}
