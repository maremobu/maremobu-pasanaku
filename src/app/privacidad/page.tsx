import Link from "next/link";
import { LegalPage } from "@/components/legal";
import { supportInfo } from "@/lib/support";
import { telefonoVisible } from "@/lib/format";

export const metadata = { title: "Política de privacidad" };

export default async function Page() {
  const s = await supportInfo();
  return (
    <LegalPage title="Política de privacidad" updated="25 de diciembre de 2026">
      <p>
        Esta política explica qué datos recoge <strong>MAREMOBU PASANAKU BOLIVIA</strong> (en adelante, «la app»), para qué los usa y qué
        puedes hacer con ellos. El responsable de la app es <strong>{s.owner}</strong>. Contacto: <a className="underline" href={`mailto:${s.email}`}>{s.email}</a>{" "}
        · WhatsApp {s.waNumber.startsWith("591") && s.waNumber.length === 11 ? telefonoVisible(s.waNumber) : `+${s.waNumber}`}.
      </p>

      <h2>1. Qué datos recogemos</h2>
      <ul>
        <li><strong>Datos de tu cuenta:</strong> nombre, número de celular, correo (opcional), contraseña (guardada cifrada, nadie puede leerla) y tu foto.</li>
        <li><strong>Carnet de identidad (opcional):</strong> número, extensión y fotos del anverso y reverso, solo si decides subirlo.</li>
        <li><strong>Datos de tus pasanakus:</strong> grupos, turnos, cuotas, pagos registrados, comprobantes que subas, multas y tu calificación de confianza.</li>
        <li><strong>Participantes anotados por un organizador:</strong> nombre y celular de personas sin cuenta. El organizador declara contar con su permiso.</li>
        <li><strong>Datos técnicos:</strong> la dirección IP para frenar intentos de acceso abusivos (se borra a los pocos días) y una cookie de sesión para mantenerte conectado.</li>
        <li><strong>Origen de la visita:</strong> una cookie propia que indica de qué red social o campaña llegaste (por ejemplo, Facebook o TikTok). Se usa solo para saber qué publicidad funciona.</li>
      </ul>

      <h2>2. Para qué los usamos</h2>
      <ul>
        <li>Para que funcione la app: ingresar, organizar grupos, hacer el sorteo, registrar pagos y generar reportes.</li>
        <li>Para que los miembros de un grupo se reconozcan entre sí (nombre y foto) y para preparar los recordatorios por WhatsApp.</li>
        <li>Para la seguridad: verificar identidades cuando un grupo exige CI y evitar fraudes o accesos indebidos.</li>
        <li>Para cobrar la suscripción de los organizadores y responder tus consultas de soporte.</li>
        <li>Para enviarte correos necesarios, como la recuperación de tu contraseña.</li>
      </ul>
      <p><strong>No vendemos ni alquilamos tus datos.</strong> No los usamos para publicidad de terceros.</p>

      <h2>3. Quién puede ver tus datos</h2>
      <ul>
        <li><strong>Los miembros de tus grupos</strong> ven tu nombre, foto, turno, estado de pagos y calificación de confianza.</li>
        <li><strong>El organizador de cada grupo</strong> ve además tu celular y, si lo subiste, tu CI, para poder revisarlo.</li>
        <li><strong>El administrador de MAREMOBU</strong> puede ver los datos para dar soporte, verificar CI y revisar pagos de suscripción.</li>
        <li><strong>Proveedores técnicos</strong> que alojan la app y envían correos: Cloudflare (servidores y archivos), Neon (base de datos) y Resend (correos). Sus servidores pueden estar fuera de Bolivia.</li>
        <li>Autoridades, solo si una ley u orden judicial lo exige.</li>
      </ul>

      <h2>4. El dinero no pasa por la app</h2>
      <p>La app no recibe, guarda ni transfiere el dinero de los pasanakus. Los pagos se hacen directamente entre las personas (efectivo o QR) y la app solo los registra.</p>

      <h2>5. Cuánto tiempo guardamos los datos</h2>
      <p>Mientras tu cuenta exista. Los datos de un grupo se conservan para que todos sus miembros tengan su historial; si el organizador elimina el grupo, se borran. Puedes pedir que eliminemos tu cuenta.</p>

      <h2>6. Tus derechos</h2>
      <p>
        Puedes ver y corregir tus datos en <Link className="underline" href="/perfil">Mi perfil</Link>. Para pedir una copia, la corrección o la
        eliminación de tus datos, escríbenos a <a className="underline" href={`mailto:${s.email}`}>{s.email}</a> o por WhatsApp. Si estás en
        un pasanaku en curso, algunos datos (pagos y turnos) pueden conservarse hasta que termine, para no perjudicar a los demás miembros.
      </p>

      <h2>7. Seguridad</h2>
      <p>Usamos conexión cifrada, contraseñas cifradas, límites contra intentos de acceso abusivos y revisión del contenido de las imágenes. Ningún sistema es perfecto: cuida tu contraseña y no la compartas.</p>

      <h2>8. Menores de edad</h2>
      <p>La app es para personas mayores de 18 años.</p>

      <h2>9. Cambios</h2>
      <p>Si cambiamos esta política, publicaremos la nueva versión aquí con su fecha. Ver también los <Link className="underline" href="/terminos">Términos de uso</Link>.</p>
    </LegalPage>
  );
}
