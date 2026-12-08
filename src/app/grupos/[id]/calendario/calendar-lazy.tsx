"use client";
import dynamic from "next/dynamic";

export const CalendarView = dynamic(() => import("./calendar-view").then((m) => m.CalendarView), {
  ssr: false,
  loading: () => <p className="text-sm text-slate-400">Cargando calendario…</p>,
});
