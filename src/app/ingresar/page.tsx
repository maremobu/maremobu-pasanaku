import Link from "next/link";
import { LoginForm } from "./login-form";

export const metadata = { title: "Ingresar" };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className="mx-auto max-w-sm space-y-4">
      <h1 className="h1">Ingresar</h1>
      <LoginForm next={next} />
      <p className="text-center text-sm">¿No tienes cuenta? <Link className="font-semibold text-brand-700" href={`/registro${next ? `?next=${encodeURIComponent(next)}` : ""}`}>Regístrate</Link></p>
    </div>
  );
}
