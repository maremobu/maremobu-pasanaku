"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function GroupTabs({ id, showDraw, showEdit = false }: { id: string; showDraw: boolean; showEdit?: boolean }) {
  const path = usePathname();
  const tabs = [
    ["", "Resumen"],
    ["/participantes", "Participantes"],
    ...(showDraw ? [["/sorteo", "Sorteo 🎡"]] : []),
    ["/rondas", "Rondas"],
    ["/calendario", "Calendario"],
    ["/reportes", "Reportes"],
    ...(showEdit ? [["/editar", "✍️ Editar"]] : []),
  ];
  return (
    <nav className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1">
      {tabs.map(([href, label]) => {
        const full = `/grupos/${id}${href}`;
        const active = href === "" ? path === full : path.startsWith(full);
        return (
          <Link key={href} href={full} className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium ${active ? "bg-brand-600 text-white" : "text-slate-600 hover:bg-slate-200"}`}>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
