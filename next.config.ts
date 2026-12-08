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
  experimental: {
    serverActions: { bodySizeLimit: "6mb" },
  },
};

export default nextConfig;
