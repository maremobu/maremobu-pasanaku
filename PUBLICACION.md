# Estado de la publicación

**En línea:** https://pasanaku.maremobu.com (la dirección anterior https://pasanaku.mauromoreira.com redirige aquí; también responde en https://maremobu-pasanaku.mauromoreiraburgos.workers.dev)

## Cómo está armado
- **App:** Cloudflare Worker `maremobu-pasanaku` (cuenta 2b3c423eea4f41377e9178ae033551b0), ~1,8 MB comprimido.
- **Base de datos:** Neon, proyecto `maremobu-pasanaku` (royal-tooth-60894814), región aws-sa-east-1 (São Paulo).
  El Worker usa el host con pooler (`…-pooler…`).
- **Imágenes:** Cloudflare KV, binding `ARCHIVOS` (namespace f3186683bc664590bdcabbb9ad98d7bb). No usa R2.
- **Secretos del Worker:** `DATABASE_URL` y `AUTH_SECRET`, cargados en Cloudflare (no están en el repositorio).
- **Publicación:** GitHub Actions (`.github/workflows/publicar.yml`) publica en cada push a `main`.
  Usa el secreto de GitHub `CLOUDFLARE_API_TOKEN`.
- **Prisma en Cloudflare:** `scripts/prisma-cloudflare.mjs` genera el cliente con `runtime = "workerd"`
  (Workers no compila WebAssembly en ejecución). En Node se usa el cliente normal (`prisma generate`).
- **Migraciones nuevas:** aplicar en Neon antes de publicar código que las use.

## Pendiente
1. Que el dueño defina el subdominio en mauromoreira.com y conectarlo al Worker.
2. El dueño se registra en la app; después se lo hace administrador (rol `ADMIN`).
3. Configurar en `/admin` el QR de cobro de la suscripción y los datos de pago.
