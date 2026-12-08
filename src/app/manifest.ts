import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MAREMOBU PASANAKU BOLIVIA",
    short_name: "Pasanaku",
    description: "Organiza tu pasanaku con sorteo en vivo, cuotas, calendario y recordatorios.",
    start_url: "/panel",
    display: "standalone",
    background_color: "#f8fafc",
    theme_color: "#d93636",
    lang: "es-BO",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
