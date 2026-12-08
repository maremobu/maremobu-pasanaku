import Link from "next/link";
import { RecoverForm } from "./recover-form";

export const metadata = { title: "Recuperar cuenta" };

export default function Page() {
  return (
    <div className="mx-auto max-w-sm space-y-4">
      <h1 className="h1">Recuperar cuenta</h1>
      <p className="text-sm text-slate-600">Escribe tu celular o el correo con el que te registraste. Te enviaremos un enlace para crear una contraseña nueva.</p>
      <RecoverForm />
      <p className="text-center text-sm"><Link className="font-semibold text-brand-700" href="/ingresar">Volver a ingresar</Link></p>
    </div>
  );
}
