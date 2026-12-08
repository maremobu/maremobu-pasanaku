"use client";
import { useState } from "react";

type Rows = Record<string, unknown>[];
const NAMES: Record<string, string> = {
  usuarios: "Usuarios", grupos: "Grupos", participantes: "Participantes", rondas: "Rondas", cuotas: "Cuotas",
  sorteo: "Sorteo", confianza: "Confianza", suscripciones: "Suscripciones", invitaciones: "Invitaciones", ajustes: "Ajustes",
};
const cell = (v: unknown) => (v === null || v === undefined ? "" : typeof v === "object" ? JSON.stringify(v) : (v as string | number | boolean));

/** Descarga un Excel con todas las tablas (una hoja por tabla) y una copia .json exacta para restaurar. */
export function BackupButton() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  async function go() {
    setBusy(true); setMsg("");
    try {
      const res = await fetch("/api/admin/respaldo", { cache: "no-store" });
      if (!res.ok) throw new Error();
      const text = await res.text();
      const data = JSON.parse(text) as { generado: string; tablas: Record<string, Rows> };
      const ExcelJS = (await import("exceljs")).default;
      const wb = new ExcelJS.Workbook();
      wb.creator = "MAREMOBU PASANAKU BOLIVIA";
      for (const [key, rows] of Object.entries(data.tablas)) {
        const ws = wb.addWorksheet(NAMES[key] ?? key);
        const cols = Array.from(new Set(rows.flatMap((r) => Object.keys(r))));
        const head = ws.addRow(cols.length ? cols : ["(sin datos)"]);
        head.eachCell((c) => { c.font = { bold: true, color: { argb: "FFFFFFFF" } }; c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFD93636" } }; });
        rows.forEach((r) => ws.addRow(cols.map((c) => cell(r[c]))));
        ws.columns.forEach((c) => { c.width = 18; });
        ws.views = [{ state: "frozen", ySplit: 1 }];
      }
      const stamp = new Date().toLocaleDateString("sv-SE", { timeZone: "America/La_Paz" });
      const save = (blob: Blob, name: string) => {
        const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      };
      save(new Blob([await wb.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `respaldo-pasanaku-${stamp}.xlsx`);
      setTimeout(() => save(new Blob([text], { type: "application/json" }), `respaldo-pasanaku-${stamp}.json`), 800);
      const n = Object.values(data.tablas).reduce((s, r) => s + r.length, 0);
      setMsg(`Listo: se descargaron 2 archivos (${n} registros). Guárdalos en tu disco E:.`);
    } catch {
      setMsg("No se pudo generar el respaldo. Intenta de nuevo.");
    } finally { setBusy(false); }
  }
  return (
    <div className="space-y-2">
      <button type="button" onClick={go} disabled={busy} className="btn-primary w-full">{busy ? "Preparando…" : "Descargar respaldo"}</button>
      {msg && <p className="text-sm text-slate-600">{msg}</p>}
    </div>
  );
}
