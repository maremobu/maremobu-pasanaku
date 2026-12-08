import Link from "next/link";
import { requireUser } from "@/lib/session";
import { subscriptionState } from "@/lib/settings";
import { NewGroupForm } from "./new-group-form";

export const metadata = { title: "Crear pasanaku" };

export default async function Page() {
  const user = await requireUser();
  const sub = subscriptionState(user);
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="h1">Crear pasanaku</h1>
      {sub.neverStarted && <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">Al crear tu primer grupo empieza tu <strong>mes gratis</strong> de organizador.</p>}
      {!sub.active ? (
        <div className="card text-sm">Tu suscripción venció. <Link href="/suscripcion" className="font-semibold text-brand-700">Renueva por USD 2</Link> para crear grupos.</div>
      ) : (
        <NewGroupForm />
      )}
    </div>
  );
}
