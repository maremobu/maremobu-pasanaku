"use client";
import dynamic from "next/dynamic";

/** exceljs se carga solo en el navegador. */
export const BackupButtonLazy = dynamic(() => import("./backup-button").then((m) => m.BackupButton), { ssr: false });
