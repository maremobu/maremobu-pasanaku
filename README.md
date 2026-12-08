# MAREMOBU PASANAKU BOLIVIA

App web instalable (PWA) para organizar pasanakus: varios organizadores, sorteo en vivo con ruleta,
control de cuotas y moras, calendario con recordatorios, QR de cobro, WhatsApp de un toque,
calificación de confianza y reportes PDF/Excel.

## Cómo funciona

1. **Organizador** crea el grupo: cuota en Bs, número de turnos, frecuencia (minutos a meses),
   multa por mora y tolerancia, forma de ingreso (código, invitación o ambos), CI obligatorio y confianza mínima.
2. **Participantes** se registran con nombre, celular, contraseña, **foto** y opcionalmente **CI** (anverso y reverso).
   Entran con el código del grupo o con un enlace de invitación de un solo uso.
3. **Sorteo**: el número 1 queda reservado al organizador; puede reservar otros números acordados.
   La ruleta sortea los números libres entre quienes no tienen turno. Todos la ven girar en vivo
   y cada resultado queda registrado (`DrawEvent`).
4. **Rondas**: se generan al iniciar. Quien cobra sube su **QR**; los demás pagan por QR (con comprobante)
   o en efectivo y lo reportan; el organizador confirma. La multa se aplica sola si el pago llega después
   de la fecha límite más la tolerancia. Quien cobra no paga su propia cuota.
5. **Confianza** (0–100, inicia en 70): +2 pago puntual, −5 con mora, −15 impago, +10 al completar un pasanaku.
6. **Suscripción**: participar es gratis. Organizar: primer mes gratis (desde el primer grupo), luego USD 2/mes.
   El pago se reporta con comprobante y el administrador lo aprueba en `/admin`.

## Tecnología

Next.js 16 · React 19 · TypeScript · Tailwind 4 · PostgreSQL + Prisma 7 · sesión con JWT (`jose`) ·
FullCalendar 7 · `pdf-lib` y `exceljs` (reportes generados en el navegador) · OpenNext para Cloudflare Workers.

## Desarrollo local

```bash
cp .env.example .env          # y completa DATABASE_URL y AUTH_SECRET
npm install
npx prisma migrate dev
npm run dev                   # http://localhost:3000
npm run admin -- 7XXXXXXX     # convierte tu cuenta en administradora
```

## Publicar en Cloudflare (tu dominio)

Cloudflare no aloja PostgreSQL, así que la base va en un servicio externo (recomendado: **Neon**, plan gratuito,
región São Paulo o Virginia). Las imágenes van a **Cloudflare R2**.

1. Crea la base en Neon y copia su cadena de conexión.
2. Aplica las tablas: `DATABASE_URL="<cadena de Neon>" npx prisma migrate deploy`
3. `npx wrangler login`
4. `npx wrangler r2 bucket create maremobu-pasanaku-archivos`
5. Secretos:
   ```bash
   npx wrangler secret put DATABASE_URL
   npx wrangler secret put AUTH_SECRET
   npx wrangler secret put APP_URL      # p. ej. https://pasanaku.tudominio.com
   ```
6. `npm run cf:deploy`
7. En el panel de Cloudflare: Workers → maremobu-pasanaku → Settings → Domains & Routes → agrega tu dominio o subdominio.

> El Worker pesa ~2 MB comprimido: entra en el plan **gratuito** de Workers (límite 3 MB).
> Para no pasarse: Prisma usa `compilerBuild = "small"`, wrangler minifica, y los reportes y el calendario
> se cargan solo en el navegador.

## Marca

Logotipo oficial en `public/brand/logo.png` (original en `logo-original.png`); íconos de la app en `public/icons/`
y `src/app/icon.png` / `apple-icon.png`. Paleta negro y rojo del logo en `src/app/globals.css`.
Tipo de cambio inicial: 12,09 Bs por USD (editable en `/admin`).
