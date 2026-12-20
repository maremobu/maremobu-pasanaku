import "server-only";

/**
 * Almacenamiento de archivos (fotos, CI, QR, comprobantes).
 * - Desarrollo: carpeta ./uploads (STORAGE_DRIVER=local, por defecto).
 * - Cloudflare KV enlazado como ARCHIVOS (STORAGE_DRIVER=kv): gratis, sin tarjeta (1 GB).
 * - Cloudflare R2 enlazado como UPLOADS (STORAGE_DRIVER=r2): para cuando el volumen crezca.
 */

const ALLOWED = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 5 * 1024 * 1024;

type R2Like = {
  delete(key: string): Promise<void>;
  put(key: string, value: ArrayBuffer, opts?: { httpMetadata?: { contentType?: string } }): Promise<unknown>;
  get(key: string): Promise<{ arrayBuffer(): Promise<ArrayBuffer>; httpMetadata?: { contentType?: string } } | null>;
};

async function r2(): Promise<R2Like> {
  const { getCloudflareContext } = await import("@opennextjs/cloudflare");
  const env = (await getCloudflareContext({ async: true })).env as unknown as { UPLOADS: R2Like };
  return env.UPLOADS;
}

type KVLike = {
  delete(key: string): Promise<void>;
  put(key: string, value: ArrayBuffer, opts?: { metadata?: { type: string } }): Promise<void>;
  getWithMetadata(key: string, type: "arrayBuffer"): Promise<{ value: ArrayBuffer | null; metadata: { type?: string } | null }>;
};

async function kv(): Promise<KVLike> {
  const { getCloudflareContext } = await import("@opennextjs/cloudflare");
  const env = (await getCloudflareContext({ async: true })).env as unknown as { ARCHIVOS: KVLike };
  return env.ARCHIVOS;
}

const isR2 = () => process.env.STORAGE_DRIVER === "r2";
const isKV = () => process.env.STORAGE_DRIVER === "kv";

function localPath(key: string) {
  if (key.includes("..")) throw new Error("Ruta inválida");
  return `${process.cwd()}/uploads/${key}`;
}

/** Revisa los primeros bytes: el archivo debe ser de verdad una imagen JPG, PNG o WEBP (no solo decirlo). */
function looksLikeImage(b: Uint8Array, type: string) {
  if (type === "image/jpeg") return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (type === "image/png") return b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  if (type === "image/webp") return String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP";
  return false;
}

export async function validateImage(file: File | null, required: boolean): Promise<string | null> {
  if (!file || file.size === 0) return required ? "Debes adjuntar una imagen." : null;
  if (!ALLOWED.includes(file.type)) return "La imagen debe ser JPG, PNG o WEBP.";
  if (file.size > MAX_BYTES) return "La imagen supera los 5 MB.";
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (!looksLikeImage(head, file.type)) return "El archivo no es una imagen válida.";
  return null;
}

/** Guarda una imagen y devuelve su clave. */
export async function saveImage(folder: string, file: File): Promise<string> {
  const problem = await validateImage(file, true);
  if (problem) throw new Error(problem);
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const key = `${folder}/${crypto.randomUUID()}.${ext}`;
  const data = await file.arrayBuffer();
  if (isKV()) {
    await (await kv()).put(key, data, { metadata: { type: file.type } });
  } else if (isR2()) {
    await (await r2()).put(key, data, { httpMetadata: { contentType: file.type } });
  } else {
    const fs = await import("node:fs/promises");
    const path = localPath(key);
    await fs.mkdir(path.substring(0, path.lastIndexOf("/")), { recursive: true });
    await fs.writeFile(path, Buffer.from(data));
  }
  return key;
}

export async function readFile(key: string): Promise<{ data: ArrayBuffer; type: string } | null> {
  if (isKV()) {
    const { value, metadata } = await (await kv()).getWithMetadata(key, "arrayBuffer");
    return value ? { data: value, type: metadata?.type ?? "image/jpeg" } : null;
  }
  if (isR2()) {
    const obj = await (await r2()).get(key);
    if (!obj) return null;
    return { data: await obj.arrayBuffer(), type: obj.httpMetadata?.contentType ?? "application/octet-stream" };
  }
  try {
    const fs = await import("node:fs/promises");
    const buf = await fs.readFile(localPath(key));
    const type = key.endsWith(".png") ? "image/png" : key.endsWith(".webp") ? "image/webp" : "image/jpeg";
    return { data: buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer, type };
  } catch {
    return null;
  }
}

/** Borra un archivo guardado (por ejemplo, al eliminar un grupo). */
export async function deleteFile(key: string): Promise<void> {
  if (isKV()) return (await kv()).delete(key);
  if (isR2()) return (await r2()).delete(key);
  const fs = await import("node:fs/promises");
  await fs.unlink(localPath(key)).catch(() => undefined);
}

export const fileUrl = (key: string | null | undefined) => (key ? `/api/archivos/${key}` : null);
