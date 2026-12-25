/**
 * Origen de cada visita (de qué red o campaña llegó), sin Pixel ni terceros.
 * Se guarda en una cookie propia la primera vez y se copia a la cuenta al registrarse.
 * Formato: "fuente" o "fuente/campaña", p. ej. "facebook/lanzamiento".
 */
export const SOURCE_COOKIE = "mp_src";

const part = (s: string) => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9_-]/g, "").slice(0, 30);

/** Limpia un valor de origen recibido (cookie) para guardarlo de forma segura. */
export function sanitizeSource(v: string | undefined | null): string | null {
  if (!v) return null;
  const [src, camp] = decodeURIComponent(v).split("/");
  const a = part(src ?? "");
  if (!a) return null;
  const b = part(camp ?? "");
  return b ? `${a}/${b}` : a;
}

export function detectSource(search: string, referrer: string, ua: string): string {
  const q = new URLSearchParams(search);
  const camp = q.get("utm_campaign") ?? "";
  const withCamp = (s: string) => sanitizeSource(camp ? `${s}/${camp}` : s) ?? "directo";
  const utm = q.get("utm_source") ?? q.get("origen");
  if (utm) return withCamp(utm);
  if (q.has("fbclid")) return withCamp(/instagram/i.test(ua) ? "instagram" : "facebook");
  if (q.has("ttclid")) return withCamp("tiktok");
  if (/Instagram/i.test(ua)) return withCamp("instagram");
  if (/FBAN|FBAV|FB_IAB|FBIOS/i.test(ua)) return withCamp("facebook");
  if (/TikTok|musical_ly|Bytedance/i.test(ua)) return withCamp("tiktok");
  let host = "";
  try { host = referrer ? new URL(referrer).hostname : ""; } catch {}
  if (/instagram\./.test(host)) return withCamp("instagram");
  if (/facebook\.|fb\.com|fb\.me/.test(host)) return withCamp("facebook");
  if (/tiktok\./.test(host)) return withCamp("tiktok");
  if (/whatsapp\.|wa\.me/.test(host)) return withCamp("whatsapp");
  if (/google\./.test(host)) return withCamp("google");
  if (host && typeof location !== "undefined" && host !== location.hostname) return withCamp(host.replace(/^www\./, "").split(".")[0]!);
  return withCamp("directo");
}

const LABELS: Record<string, string> = {
  facebook: "Facebook", instagram: "Instagram", tiktok: "TikTok", whatsapp: "WhatsApp", google: "Google", directo: "Directo o desconocido",
};
export function sourceLabel(v: string | null | undefined) {
  if (!v) return "Sin dato (cuentas antiguas)";
  const [s, c] = v.split("/");
  const name = LABELS[s!] ?? s!.charAt(0).toUpperCase() + s!.slice(1);
  return c ? `${name} · campaña "${c}"` : name;
}
