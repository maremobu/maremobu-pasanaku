import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.APP_URL || "https://pasanaku.mauromoreira.com";
  return ["", "/registro", "/ingresar", "/privacidad", "/terminos"].map((p) => ({ url: `${base}${p}`, changeFrequency: "monthly", priority: p ? 0.5 : 1 }));
}
