// Genera el cliente Prisma en modo Cloudflare (runtime "workerd"): el motor WebAssembly
// se importa como módulo, porque Workers no permite compilar WebAssembly en ejecución.
import fs from "node:fs";
import { execSync } from "node:child_process";

const src = fs.readFileSync("prisma/schema.prisma", "utf8");
const out = src.replace(/(provider\s*=\s*"prisma-client"\n)/, `$1  runtime = "workerd"\n`);
if (out === src) throw new Error("No se encontró el generador prisma-client");
fs.writeFileSync("prisma/schema.cloudflare.prisma", out);
execSync("npx prisma generate --schema prisma/schema.cloudflare.prisma", { stdio: "inherit" });
fs.rmSync("prisma/schema.cloudflare.prisma");
