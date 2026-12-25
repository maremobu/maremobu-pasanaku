import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { Logo } from "@/components/logo";
import { HowItWorks } from "@/components/how-it-works";
import { SupportButton } from "@/components/support-button";
import { supportInfo } from "@/lib/support";
import { exchangeRate, SUBSCRIPTION_USD, TRIAL_DAYS } from "@/lib/settings";
import { bs } from "@/lib/format";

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
  const [rate, support] = await Promise.all([exchangeRate(), supportInfo()]);
  const price = bs(SUBSCRIPTION_USD * rate);
  const FAQ: [string, React.ReactNode][] = [
    ["¿La app maneja mi dinero?", "No. El dinero se paga directamente entre los participantes, en efectivo o por QR. La app solo lleva el control: quién pagó, quién debe y a quién le toca cobrar."],
    ["¿Cuánto cuesta?", `Participar en grupos es gratis. Para organizar: ${TRIAL_DAYS} días gratis desde tu primer grupo y luego USD ${SUBSCRIPTION_USD} al mes (≈ ${price}). Sin cobros automáticos: pagas por QR solo si quieres seguir.`],
    ["¿Todos tienen que descargar la app?", "No. Puedes anotar a mano a quienes no la usarán (nombre y celular) y avisarles por WhatsApp con un toque. Los que se registran ven el sorteo y sus turnos en su celular."],
    ["¿El sorteo es justo?", "Sí. La ruleta elige al azar frente a todos y queda registrado. El organizador puede reservar números antes (el 1 es suyo por defecto) y eso se ve claramente."],
    ["¿Qué pasa si alguien se atrasa?", "La app calcula la multa según la tolerancia del grupo, te prepara el recordatorio por WhatsApp y su calificación de confianza baja si no cumple."],
    ["¿Mis datos están seguros?", <>Usamos conexión cifrada y contraseñas cifradas, y no vendemos tus datos. Lee nuestra <Link className="underline" href="/privacidad">política de privacidad</Link>.</>],
  ];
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
          <p className="text-xs text-neutral-300">Primer mes gratis para organizadores. Luego USD {SUBSCRIPTION_USD} al mes (≈ {price}). Participar es gratis.</p>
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
      <section className="mx-auto max-w-2xl space-y-3">
        <h2 className="text-center text-2xl font-extrabold">Preguntas frecuentes</h2>
        {FAQ.map(([q, a]) => (
          <details key={q} className="card group">
            <summary className="cursor-pointer font-semibold">{q}</summary>
            <p className="mt-2 text-sm text-slate-600">{a}</p>
          </details>
        ))}
      </section>
      <section className="mx-auto max-w-2xl space-y-3 rounded-3xl bg-brand-50 p-6 text-center">
        <h2 className="text-xl font-extrabold">¿Listo para ordenar tu pasanaku?</h2>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/registro" className="btn-primary">Crear cuenta gratis</Link>
          <SupportButton number={support.waNumber} className="btn-whatsapp">Tengo una pregunta</SupportButton>
        </div>
      </section>
    </div>
  );
}
