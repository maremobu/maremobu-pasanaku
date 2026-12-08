import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { PrismaClient } from "@/generated/prisma/client";

function createClient() {
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
  return new PrismaClient({ adapter });
}

const onWorkers = typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";

// Servidor Node (desarrollo): un solo cliente reutilizado.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

// Cloudflare Workers: una conexión no puede compartirse entre visitas,
// así que se crea un cliente por petición (clave: el contexto de la petición).
const perRequest = new WeakMap<object, PrismaClient>();

function client(): PrismaClient {
  if (onWorkers) {
    const { ctx } = getCloudflareContext();
    let c = perRequest.get(ctx);
    if (!c) {
      c = createClient();
      perRequest.set(ctx, c);
    }
    return c;
  }
  return (globalForPrisma.prisma ??= createClient());
}

export const db = new Proxy({} as PrismaClient, {
  get(_, prop) {
    const c = client();
    const value = Reflect.get(c, prop, c);
    return typeof value === "function" ? value.bind(c) : value;
  },
});
