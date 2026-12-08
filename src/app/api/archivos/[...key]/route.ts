import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { readFile } from "@/lib/storage";

/**
 * Sirve imágenes solo a quien corresponde:
 * - fotos de perfil y QR: cualquier usuario con sesión
 * - CI: el dueño, un admin o el organizador de un grupo donde esté la persona
 * - comprobantes: el que pagó, el organizador del grupo o un admin
 * - pagos de suscripción: el dueño o un admin
 */
export async function GET(_: Request, ctx: { params: Promise<{ key: string[] }> }) {
  const key = (await ctx.params).key.join("/");
  const user = await getCurrentUser();
  if (!user) return new Response("No autenticado", { status: 401 });
  const folder = key.split("/")[0];
  const admin = user.role === "ADMIN";
  let allowed = false;

  if (folder === "fotos" || folder === "qr" || folder === "plataforma") allowed = true;
  else if (folder === "ci") {
    const owner = await db.user.findFirst({ where: { OR: [{ ciFrontKey: key }, { ciBackKey: key }] }, select: { id: true } });
    allowed = !!owner && (admin || owner.id === user.id ||
      (await db.membership.count({ where: { userId: owner.id, group: { organizerId: user.id } } })) > 0);
  } else if (folder === "comprobantes") {
    const c = await db.contribution.findFirst({ where: { receiptKey: key }, include: { membership: true, round: { include: { group: true } } } });
    allowed = !!c && (admin || c.membership.userId === user.id || c.round.group.organizerId === user.id);
  } else if (folder === "suscripciones") {
    const p = await db.subscriptionPayment.findFirst({ where: { receiptKey: key } });
    allowed = !!p && (admin || p.userId === user.id);
  }
  if (!allowed) return new Response("Sin acceso", { status: 403 });

  const file = await readFile(key);
  if (!file) return new Response("No encontrado", { status: 404 });
  return new Response(file.data, {
    headers: { "Content-Type": file.type, "Cache-Control": "private, max-age=86400", "X-Content-Type-Options": "nosniff" },
  });
}
