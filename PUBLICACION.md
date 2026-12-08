# Estado de la publicación (pendiente)

Hecho:
- Código completo en `main`. Compila, pasa lint y la prueba de punta a punta.
- Worker de Cloudflare: ~2 MB comprimido (entra en el plan gratuito).
- Copia local del dueño en `E:\DESCARGAS 2020\APLICACIONES MAREMOBU\MAREMOBU PASANAKU`.
- Entorno de Claude Code en la nube "maremobu-pasanaku" con acceso a `api.cloudflare.com` y `console.neon.tech`.

Falta (en este orden):
1. Llaves en el entorno "maremobu-pasanaku", sección *Network secrets*:
   - `api.cloudflare.com`: token de Cloudflare con la plantilla "Edit Cloudflare Workers" (Authorization: Bearer).
   - `console.neon.tech`: API key de Neon (Authorization: Bearer).
2. Con la API de Neon, crear el proyecto `maremobu-pasanaku` (región aws-sa-east-1, São Paulo) y obtener la cadena de conexión.
3. Aplicar las migraciones (`prisma migrate deploy`). Para eso hace falta permitir el host `ep-…neon.tech` de la base en el entorno.
4. Con la API de Cloudflare, crear el bucket R2 `maremobu-pasanaku-archivos`.
5. Cargar los secretos del Worker: `DATABASE_URL`, `AUTH_SECRET` (`openssl rand -base64 32`) y `APP_URL`.
6. Ejecutar `npm run cf:deploy`.
7. Conectar el dominio del dueño, que ya está en Cloudflare. Hay que preguntarle qué subdominio quiere (por ejemplo, pasanaku.sudominio.com).
8. El dueño crea su cuenta en la app y se lo hace administrador con `npm run admin -- 7XXXXXXX`, apuntando a la base de Neon.

Decisiones ya tomadas por el dueño: paleta negro y rojo de su logo, tipo de cambio inicial 12,09, quien cobra no paga
su propia cuota, y con la suscripción vencida el organizador no puede administrar pero los participantes siguen viendo el grupo.
