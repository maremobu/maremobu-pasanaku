import Link from "next/link";
import { LegalPage } from "@/components/legal";
import { supportInfo } from "@/lib/support";
import { SUBSCRIPTION_USD, TRIAL_DAYS } from "@/lib/settings";

export const metadata = { title: "Términos de uso" };

export default async function Page() {
  const s = await supportInfo();
  return (
    <LegalPage title="Términos de uso" updated="25 de diciembre de 2026">
      <p>
        Al crear una cuenta o usar <strong>MAREMOBU PASANAKU BOLIVIA</strong> («la app»), aceptas estos términos. La app es de <strong>{s.owner}</strong>.
        Consultas: <a className="underline" href={`mailto:${s.email}`}>{s.email}</a>.
      </p>

      <h2>1. Qué es la app</h2>
      <p>
        Es una <strong>herramienta para organizar pasanakus</strong>: crear grupos, sortear turnos, llevar el control de cuotas y moras, y preparar
        recordatorios. <strong>No es un banco ni una entidad financiera:</strong> no recibe, guarda, presta ni invierte dinero, y no garantiza pagos.
      </p>

      <h2>2. Responsabilidad de los participantes</h2>
      <ul>
        <li>Cada pasanaku es un acuerdo entre sus participantes. El organizador define las reglas (cuota, frecuencia, multas) y es responsable de administrarlo con honestidad.</li>
        <li>Si un participante no paga o no cumple, la app ayuda a registrarlo y a avisar, pero <strong>MAREMOBU no responde por las deudas ni por el dinero</strong> entre participantes.</li>
        <li>Únete solo a grupos de personas que conoces y en quienes confías. La calificación de confianza es una referencia, no una garantía.</li>
      </ul>

      <h2>3. Tu cuenta</h2>
      <ul>
        <li>Debes ser mayor de 18 años y dar datos reales. Tu foto debe ser tuya.</li>
        <li>Cuida tu contraseña: eres responsable de lo que se haga con tu cuenta.</li>
        <li>Si anotas a personas sin cuenta, declaras tener su permiso para registrar su nombre y celular.</li>
      </ul>

      <h2>4. Suscripción de organizadores</h2>
      <ul>
        <li>Participar en grupos es gratis.</li>
        <li>Para crear y administrar pasanakus: <strong>{TRIAL_DAYS} días gratis</strong> desde tu primer grupo y luego <strong>USD {SUBSCRIPTION_USD} al mes</strong> (o su equivalente en bolivianos).</li>
        <li>El pago se hace por QR o transferencia y se activa cuando MAREMOBU lo confirma. <strong>No hay cobros automáticos.</strong></li>
        <li>Si la suscripción vence, tus grupos y datos se conservan, pero no podrás administrarlos hasta renovarla.</li>
        <li>Si crees que hubo un error en un cobro, escríbenos y lo revisamos.</li>
      </ul>

      <h2>5. Uso prohibido</h2>
      <ul>
        <li>Usar la app para estafas, cadenas o esquemas piramidales, o para cobrar dinero con engaños.</li>
        <li>Subir fotos o documentos de otra persona, o contenido ilegal u ofensivo.</li>
        <li>Intentar entrar a cuentas ajenas o dañar el funcionamiento de la app.</li>
      </ul>
      <p>Podemos suspender cuentas que incumplan estas reglas.</p>

      <h2>6. Disponibilidad</h2>
      <p>Trabajamos para que la app funcione siempre, pero puede haber interrupciones o errores. Te recomendamos descargar tus reportes periódicamente.</p>

      <h2>7. Cambios</h2>
      <p>Podemos actualizar estos términos; la nueva versión se publicará aquí con su fecha. Tus datos se tratan según la <Link className="underline" href="/privacidad">Política de privacidad</Link>.</p>
    </LegalPage>
  );
}
