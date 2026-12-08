// Uso: npm run admin -- 7XXXXXXX   → convierte esa cuenta en administradora de MAREMOBU
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const raw = process.argv[2] ?? "";
const digits = raw.replace(/\D/g, "");
const phone = digits.startsWith("591") ? digits : `591${digits}`;
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
const user = await db.user.update({ where: { phone }, data: { role: "ADMIN" } }).catch(() => null);
console.log(user ? `✔ ${user.name} ahora es administrador.` : `No existe una cuenta con el celular ${raw}.`);
await db.$disconnect();
