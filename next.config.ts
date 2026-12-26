import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Herramientas de desarrollo que el rastreo de archivos arrastraba al paquete de Cloudflare
  // (CLI de Prisma, simuladores, motores WebAssembly de otras bases de datos).
  outputFileTracingExcludes: {
    "*": [
      "node_modules/prisma/**",
      "node_modules/@prisma/dev/**",
      "node_modules/@prisma/client/runtime/query_compiler_*",
      "node_modules/@electric-sql/**",
      "node_modules/miniflare/**",
      "node_modules/wrangler/**",
      "node_modules/@img/**",
      "node_modules/@cloudflare/**",
      "node_modules/workerd/**",
      "node_modules/esbuild/**",
      "node_modules/@esbuild/**",
      "node_modules/typescript/**",
      "node_modules/next/dist/compiled/@vercel/og/**",
      "node_modules/next/dist/compiled/source-map08/**",
      "node_modules/next/dist/compiled/@mswjs/**",
    ],
  },
  // El dominio anterior lleva a la misma página en el dominio nuevo (conserva ruta y parámetros).
  async redirects() {
    return [{
      source: "/:path*",
      has: [{ type: "host", value: "pasanaku.mauromoreira.com" }],
      destination: "https://pasanaku.maremobu.com/:path*",
      permanent: true,
    }];
  },
  // Cabeceras de seguridad para todas las páginas
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "DENY" }, // nadie puede meter la app dentro de otra página (clickjacking)
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=()" },
        { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
      ],
    }];
  },
  poweredByHeader: false,
  experimental: {
    serverActions: { bodySizeLimit: "6mb" },
  },
};

export default nextConfig;
