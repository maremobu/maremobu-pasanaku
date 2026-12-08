import type { FrequencyUnit } from "@/generated/prisma/enums";

/** Suma n periodos a una fecha. Los meses respetan el día del mes cuando es posible. */
export function addPeriods(start: Date, value: number, unit: FrequencyUnit, n = 1): Date {
  const d = new Date(start);
  const total = value * n;
  switch (unit) {
    case "MINUTOS":
      return new Date(d.getTime() + total * 60_000);
    case "HORAS":
      return new Date(d.getTime() + total * 3_600_000);
    case "DIAS":
      return new Date(d.getTime() + total * 86_400_000);
    case "SEMANAS":
      return new Date(d.getTime() + total * 7 * 86_400_000);
    case "MESES": {
      const r = new Date(d);
      const day = r.getUTCDate();
      r.setUTCDate(1);
      r.setUTCMonth(r.getUTCMonth() + total);
      const last = new Date(Date.UTC(r.getUTCFullYear(), r.getUTCMonth() + 1, 0)).getUTCDate();
      r.setUTCDate(Math.min(day, last));
      return r;
    }
  }
}

export function graceMs(value: number, unit: FrequencyUnit) {
  const base = new Date(0);
  return addPeriods(base, value, unit).getTime();
}

/** ¿Ya pasó este instante? (se evalúa en el servidor en cada request) */
export function isPast(ms: number) {
  return Date.now() > ms;
}
