import Link from "next/link";
import { findValidReset } from "@/lib/reset";
import { ResetForm } from "./reset-form";

export const metadata = { title: "Nueva contraseña" };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const reset = await findValidReset(token);
  if (!reset) {
    return (
      <div className="card mx-auto max-w-sm space-y-3 text-center">
        <h1 className="h2">Enlace no válido</h1>
        <p className="text-sm text-slate-600">El enlace venció o ya fue usado.</p>
        <Link href="/recuperar" className="btn-primary">Pedir otro enlace</Link>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-sm space-y-4">
      <h1 className="h1">Crea tu nueva contraseña</h1>
      <p className="text-sm text-slate-600">Cuenta de <strong>{reset.user.name}</strong>.</p>
      <ResetForm token={token} />
    </div>
  );
}
