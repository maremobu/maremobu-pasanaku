import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { RegisterSW } from "@/components/register-sw";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "MAREMOBU PASANAKU BOLIVIA", template: "%s · MAREMOBU PASANAKU" },
  description: "Organiza tu pasanaku: sorteo en vivo, control de cuotas, calendario y recordatorios por WhatsApp.",
  applicationName: "MAREMOBU PASANAKU",
  appleWebApp: { capable: true, title: "Pasanaku", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#0b6e3f" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-BO" className={inter.variable}>
      <body className="min-h-dvh flex flex-col">
        <SiteHeader />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>
        <footer className="border-t border-slate-200 py-4 text-center text-xs text-slate-500">
          MAREMOBU PASANAKU BOLIVIA · El dinero se paga por fuera (efectivo o QR); la app lleva el control.
        </footer>
        <RegisterSW />
      </body>
    </html>
  );
}
