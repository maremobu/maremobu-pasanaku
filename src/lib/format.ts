import type { FrequencyUnit } from "@/generated/prisma/enums";

export const TZ = "America/La_Paz";

export function bs(value: number | string | { toString(): string }) {
  const n = Number(value.toString());
  return `Bs ${n.toLocaleString("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function fecha(d: Date | string, conHora = true) {
  return new Date(d).toLocaleString("es-BO", {
    timeZone: TZ,
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(conHora ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

const UNIT_LABEL: Record<FrequencyUnit, [string, string]> = {
  MINUTOS: ["minuto", "minutos"],
  HORAS: ["hora", "horas"],
  DIAS: ["día", "días"],
  SEMANAS: ["semana", "semanas"],
  MESES: ["mes", "meses"],
};

export function periodo(value: number, unit: FrequencyUnit) {
  const [one, many] = UNIT_LABEL[unit];
  return value === 1 ? `cada ${one}` : `cada ${value} ${many}`;
}

export function duracion(value: number, unit: FrequencyUnit) {
  const [one, many] = UNIT_LABEL[unit];
  return `${value} ${value === 1 ? one : many}`;
}

/** Interpreta un valor de <input type="datetime-local"> como hora de Bolivia (UTC-4, sin horario de verano). */
export function parseBoliviaDateTime(v: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return null;
  const d = new Date(`${v}:00-04:00`);
  return isNaN(d.getTime()) ? null : d;
}

export function toBoliviaInput(d: Date) {
  const local = new Date(d.getTime() - 4 * 3600_000);
  return local.toISOString().slice(0, 16);
}

/** Normaliza un celular boliviano a 591XXXXXXXX. */
export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  const local = digits.startsWith("591") ? digits.slice(3) : digits;
  if (!/^[567]\d{7}$/.test(local)) return null;
  return `591${local}`;
}

export const telefonoVisible = (p: string) => `+591 ${p.slice(3, 6)} ${p.slice(6)}`;
