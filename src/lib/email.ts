import "server-only";

/**
 * Envío de correos con Resend (https://resend.com, 3.000 correos/mes gratis).
 * Requiere el secreto RESEND_API_KEY y, opcionalmente, EMAIL_FROM con un dominio verificado en Resend.
 */
export const emailConfigured = () => !!process.env.RESEND_API_KEY;

export async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  if (!emailConfigured()) return false;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || "MAREMOBU Pasanaku <onboarding@resend.dev>",
      to: [to],
      subject,
      html,
    }),
  });
  if (!res.ok) console.error("Resend", res.status, await res.text().catch(() => ""));
  return res.ok;
}

/** Escapa texto escrito por usuarios antes de ponerlo en un correo HTML. */
export const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
