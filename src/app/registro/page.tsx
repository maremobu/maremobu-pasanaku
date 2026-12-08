import Link from "next/link";
import { RegisterForm } from "./register-form";

export const metadata = { title: "Crear cuenta" };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className="mx-auto max-w-md space-y-4">
      <h1 className="h1">Crear cuenta</h1>
      <p className="text-sm text-slate-600">Regístrate con tus datos y una foto tuya para que el grupo te reconozca.</p>
      <RegisterForm next={next} />
      <p className="text-center text-sm">¿Ya tienes cuenta? <Link className="font-semibold text-brand-700" href={`/ingresar${next ? `?next=${encodeURIComponent(next)}` : ""}`}>Ingresa</Link></p>
    </div>
  );
}
