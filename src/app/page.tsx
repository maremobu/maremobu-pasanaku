import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { Logo } from "@/components/logo";
import { HowItWorks } from "@/components/how-it-works";

const FEATURES = [
  ["🎡", "Sorteo en vivo", "Ruleta transparente. El organizador reserva números (el 1 es suyo) y se sortea el resto frente a todos."],
  ["📅", "Calendario de turnos", "Quién cobra y cuándo, con recordatorios para agregar a tu celular."],
  ["💵", "Cuotas y moras", "Pagos en efectivo o QR con comprobante. Multas automáticas según la tolerancia del grupo."],
  ["📲", "WhatsApp de un toque", "Avisos de pago y de cobro ya redactados, listos para enviar."],
  ["⭐", "Confianza", "Cada participante tiene una calificación según su puntualidad en todos sus pasanakus."],
  ["📄", "Reportes", "Estado de cuenta en PDF y Excel por grupo y por participante."],
];

export default async function Home() {
  if (await getCurrentUser()) redirect("/panel");
  return (
    <div className="space-y-10">
      <section className="rounded-3xl bg-gradient-to-br from-neutral-900 via-neutral-900 to-brand-700 px-6 py-12 text-white">
        <div className="mx-auto max-w-2xl space-y-5 text-center">
          <div className="inline-block rounded-2xl bg-white px-4 py-2"><Logo compact /></div>
          <h1 className="text-3xl font-extrabold sm:text-4xl">Tu pasanaku, en orden y sin peleas</h1>
          <p className="text-neutral-300">Organiza grupos, sortea los turnos en vivo, controla cuotas y moras, y recuerda a todos por WhatsApp. Hecho para Bolivia.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/registro" className="btn-primary">Crear cuenta gratis</Link>
            <Link href="/unirse" className="btn border border-white/40 text-white hover:bg-white/10">Tengo un código</Link>
          </div>
          <p className="text-xs text-neutral-300">Primer mes gratis para organizadores. Luego USD 2 al mes (o su equivalente en Bs). Participar es gratis.</p>
        </div>
      </section>
      <section className="space-y-4">
        <div className="text-center">
          <h2 className="text-2xl font-extrabold">Así funciona</h2>
          <p className="text-sm text-slate-600">De crear el grupo a cobrar el pozo, en 5 pasos.</p>
        </div>
        <HowItWorks />
      </section>
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map(([icon, title, text]) => (
          <div key={title} className="card">
            <div className="text-2xl">{icon}</div>
            <h2 className="h2 mt-2">{title}</h2>
            <p className="mt-1 text-sm text-slate-600">{text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
