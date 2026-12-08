"use client";
import { useState } from "react";

const BOL = "America/La_Paz";
type Report = {
  generatedAt: string; full: boolean; me: { id: string; name: string } | null;
  group: { name: string; organizer: string; amount: number; slots: number; lateFee: number; status: string };
  members: { id: string; name: string; turn: number | null; trust?: number; phone?: string }[];
  rounds: {
    number: number; dueAt: string; status: string; recipient: string; deliveredAt: string | null; deliveryMethod: string | null;
    confirmedCount: number; totalCount: number;
    contributions: { membershipId: string; name: string; amount: number; lateFee: number; status: string; method: string | null; reportedAt: string | null; confirmedAt: string | null; unpaid: boolean }[];
  }[];
};

const f = (d: string | null) => (d ? new Date(d).toLocaleString("es-BO", { timeZone: BOL, day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "");
const money = (n: number) => `Bs ${n.toFixed(2)}`;
const ST: Record<string, string> = { PENDIENTE: "Pendiente", REPORTADO: "Reportado", CONFIRMADO: "Confirmado", RECHAZADO: "Rechazado", EN_CURSO: "En curso", ENTREGADA: "Entregada" };

/** Construye las tablas del reporte (mismas para PDF y Excel). */
function tables(r: Report, kind: "grupo" | "personal") {
  const out: { title: string; head: string[]; rows: (string | number)[][] }[] = [];
  out.push({
    title: "Rondas",
    head: ["Ronda", "Fecha límite", "Cobra", "Pagos", "Estado", "Entregado"],
    rows: r.rounds.map((x) => [x.number, f(x.dueAt), x.recipient, `${x.confirmedCount}/${x.totalCount}`, ST[x.status] ?? x.status, f(x.deliveredAt)]),
  });
  const contribs = r.rounds.flatMap((x) => x.contributions.map((c) => ({ ...c, round: x.number, due: x.dueAt })))
    .filter((c) => kind === "grupo" || c.membershipId === r.me?.id);
  if (r.full || kind === "personal") {
    out.push({
      title: kind === "personal" ? `Mis cuotas (${r.me?.name ?? ""})` : "Pagos",
      head: ["Ronda", "Participante", "Cuota", "Multa", "Medio", "Estado", "Pagado"],
      rows: contribs.map((c) => [c.round, c.name, money(c.amount), money(c.lateFee), c.method === "QR" ? "QR" : c.method ? "Efectivo" : "", c.unpaid && c.status !== "CONFIRMADO" ? "IMPAGO" : ST[c.status] ?? c.status, f(c.confirmedAt ?? c.reportedAt)]),
    });
  }
  if (kind === "grupo" && r.full) {
    out.push({
      title: "Participantes",
      head: ["Turno", "Nombre", "Celular", "Confianza", "Pagado", "Multas", "Debe"],
      rows: r.members.map((m) => {
        const cs = r.rounds.flatMap((x) => x.contributions.filter((c) => c.membershipId === m.id).map((c) => ({ ...c, active: x.status !== "PENDIENTE" })));
        const paid = cs.filter((c) => c.status === "CONFIRMADO");
        const owed = cs.filter((c) => c.active && c.status !== "CONFIRMADO");
        return [m.turn ?? "", m.name, m.phone ? `+${m.phone}` : "", m.trust ?? "", money(paid.reduce((s, c) => s + c.amount, 0)),
          money(paid.reduce((s, c) => s + c.lateFee, 0)), money(owed.reduce((s, c) => s + c.amount, 0))];
      }),
    });
  }
  if (kind === "personal") {
    const mine = contribs;
    out.push({
      title: "Resumen",
      head: ["Concepto", "Monto"],
      rows: [
        ["Mi turno de cobro", String(r.members.find((m) => m.id === r.me?.id)?.turn ?? "")],
        ["Total pagado", money(mine.filter((c) => c.status === "CONFIRMADO").reduce((s, c) => s + c.amount, 0))],
        ["Multas", money(mine.reduce((s, c) => s + c.lateFee, 0))],
        ["Cuotas por pagar", String(mine.filter((c) => c.status !== "CONFIRMADO").length)],
      ],
    });
  }
  return out;
}

async function toExcel(r: Report, kind: "grupo" | "personal") {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = "MAREMOBU PASANAKU BOLIVIA";
  for (const t of tables(r, kind)) {
    const ws = wb.addWorksheet(t.title.slice(0, 30).replace(/[\\/?*[\]:]/g, ""));
    ws.addRow([`${r.group.name} — ${t.title}`]).font = { bold: true, size: 14, color: { argb: "FFD93636" } };
    ws.addRow([`Generado: ${f(r.generatedAt)} · Organiza: ${r.group.organizer}`]).font = { italic: true, color: { argb: "FF64748B" } };
    ws.addRow([]);
    const head = ws.addRow(t.head);
    head.eachCell((c) => { c.font = { bold: true, color: { argb: "FFFFFFFF" } }; c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFD93636" } }; });
    t.rows.forEach((row, i) => {
      const xr = ws.addRow(row);
      if (i % 2) xr.eachCell((c) => { c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFDEEEE" } }; });
    });
    ws.columns.forEach((col, i) => { col.width = Math.max(10, ...[t.head[i] ?? "", ...t.rows.map((x) => String(x[i] ?? ""))].map((s) => String(s).length + 2)); });
  }
  const buf = await wb.xlsx.writeBuffer();
  return new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

/** Quita caracteres que las fuentes estándar del PDF no pueden dibujar. */
const pdfSafe = (s: string) => s.normalize("NFC").replace(/[^\x20-\x7E -ÿ]/g, "");

async function toPdf(r: Report, kind: "grupo" | "personal") {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const green = rgb(0.851, 0.212, 0.212); // rojo MAREMOBU
  const W = 842, H = 595, M = 36; // A4 horizontal
  let page = doc.addPage([W, H]);
  let y = H - M;

  const header = () => {
    page.drawRectangle({ x: 0, y: H - 50, width: W, height: 50, color: green });
    page.drawText("MAREMOBU PASANAKU BOLIVIA", { x: M, y: H - 32, size: 14, font: bold, color: rgb(1, 1, 1) });
    page.drawText(pdfSafe(`${r.group.name} · ${kind === "personal" ? "Estado de cuenta" : "Reporte del grupo"} · ${f(r.generatedAt)}`), { x: M + 230, y: H - 31, size: 10, font, color: rgb(1, 1, 1) });
    y = H - 72;
  };
  header();

  for (const t of tables(r, kind)) {
    const colW = (W - 2 * M) / t.head.length;
    const need = () => { if (y < M + 30) { page = doc.addPage([W, H]); header(); } };
    need();
    page.drawText(pdfSafe(t.title), { x: M, y, size: 12, font: bold, color: green });
    y -= 18;
    const row = (cells: (string | number)[], isHead: boolean, shade: boolean) => {
      need();
      if (isHead) page.drawRectangle({ x: M, y: y - 4, width: W - 2 * M, height: 16, color: green });
      else if (shade) page.drawRectangle({ x: M, y: y - 4, width: W - 2 * M, height: 16, color: rgb(0.992, 0.933, 0.933) });
      cells.forEach((c, i) => {
        let text = pdfSafe(String(c));
        const f2 = isHead ? bold : font;
        while (text.length > 1 && f2.widthOfTextAtSize(text, 8.5) > colW - 6) text = text.slice(0, -2) + ".";
        page.drawText(text, { x: M + i * colW + 3, y, size: 8.5, font: f2, color: isHead ? rgb(1, 1, 1) : rgb(0.06, 0.09, 0.16) });
      });
      y -= 16;
    };
    row(t.head, true, false);
    t.rows.forEach((x, i) => row(x, false, i % 2 === 1));
    y -= 14;
  }
  const bytes = await doc.save();
  return new Blob([bytes as BlobPart], { type: "application/pdf" });
}

function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export function ReportButtons({ groupId, kind }: { groupId: string; kind: "grupo" | "personal" }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(fmt: "pdf" | "xlsx") {
    setBusy(fmt); setError(null);
    try {
      const res = await fetch(`/api/grupos/${groupId}/reporte`, { cache: "no-store" });
      if (!res.ok) throw new Error();
      const data: Report = await res.json();
      const base = `pasanaku-${data.group.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${kind}`;
      download(fmt === "pdf" ? await toPdf(data, kind) : await toExcel(data, kind), `${base}.${fmt}`);
    } catch {
      setError("No se pudo generar el reporte.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <button onClick={() => run("pdf")} disabled={!!busy} className="btn-primary flex-1">{busy === "pdf" ? "Generando…" : "Descargar PDF"}</button>
        <button onClick={() => run("xlsx")} disabled={!!busy} className="btn-secondary flex-1">{busy === "xlsx" ? "Generando…" : "Descargar Excel"}</button>
      </div>
      {error && <p className="text-sm text-alert-600">{error}</p>}
    </div>
  );
}
