"use client";
import dynamic from "next/dynamic";

/** Se carga solo en el navegador: así exceljs y pdf-lib no entran al paquete del servidor. */
export const ReportButtons = dynamic(() => import("./report-buttons").then((m) => m.ReportButtons), {
  ssr: false,
  loading: () => <p className="text-sm text-slate-400">Cargando…</p>,
});
