import "server-only";
import { db } from "./db";

export const SUPPORT_DEFAULTS = { whatsapp: "57756576", email: "soportealosusuarios@gmail.com", owner: "Maremobu" };

/** Datos de soporte que el administrador puede cambiar en /admin. */
export async function supportInfo() {
  // Si la base no está disponible (p. ej. al compilar), se usan los datos por defecto.
  const rows = await db.appSetting
    .findMany({ where: { key: { in: ["soporte_whatsapp", "soporte_correo"] } } })
    .catch(() => [] as { key: string; value: string }[]);
  const get = (k: string) => rows.find((r) => r.key === k)?.value;
  const whatsapp = get("soporte_whatsapp") || SUPPORT_DEFAULTS.whatsapp;
  return {
    whatsapp,
    waNumber: whatsapp.length === 8 ? `591${whatsapp}` : whatsapp,
    email: get("soporte_correo") || SUPPORT_DEFAULTS.email,
    owner: SUPPORT_DEFAULTS.owner,
  };
}
