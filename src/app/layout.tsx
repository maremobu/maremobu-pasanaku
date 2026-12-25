import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { RegisterSW } from "@/components/register-sw";
import { SourceTracker } from "@/components/source-tracker";
import { InAppHint } from "@/components/in-app-hint";
import { SupportButton } from "@/components/support-button";
import { supportInfo } from "@/lib/support";
import Link from "next/link";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

const DESCRIPTION = "Organiza tu pasanaku: sorteo en vivo, control de cuotas y moras, calendario y recordatorios por WhatsApp. Hecho para Bolivia.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL || "https://pasanaku.mauromoreira.com"),
  title: { default: "MAREMOBU PASANAKU BOLIVIA", template: "%s · MAREMOBU PASANAKU" },
  description: DESCRIPTION,
  openGraph: {
    type: "website", locale: "es_BO", siteName: "MAREMOBU PASANAKU", url: "/",
    title: "Tu pasanaku, en orden y sin peleas",
    description: DESCRIPTION,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "MAREMOBU PASANAKU BOLIVIA" }],
  },
  twitter: { card: "summary_large_image", title: "Tu pasanaku, en orden y sin peleas", description: DESCRIPTION, images: ["/og.png"] },
  applicationName: "MAREMOBU PASANAKU",
  appleWebApp: { capable: true, title: "Pasanaku", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#d93636" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const support = await supportInfo();
  return (
    <html lang="es-BO" className={inter.variable}>
      <body className="min-h-dvh flex flex-col">
        <SiteHeader />
        <InAppHint />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>
        <footer className="space-y-2 border-t border-slate-200 px-4 py-4 text-center text-xs text-slate-500">
          <p>MAREMOBU PASANAKU BOLIVIA · El dinero se paga por fuera (efectivo o QR); la app lleva el control.</p>
          <p className="flex flex-wrap justify-center gap-x-4 gap-y-1">
            <SupportButton number={support.waNumber} />
            <a className="underline" href={`mailto:${support.email}`}>{support.email}</a>
            <Link className="underline" href="/privacidad">Privacidad</Link>
            <Link className="underline" href="/terminos">Términos de uso</Link>
          </p>
        </footer>
        <RegisterSW />
        <SourceTracker />
      </body>
    </html>
  );
}
