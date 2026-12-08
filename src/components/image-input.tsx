"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";

/**
 * Campo de imagen que reduce y comprime la foto en el celular antes de subirla
 * (ahorra datos móviles y espacio). Usa la cámara en celulares si capture está activo.
 */
export function ImageInput({
  name, label, required, hint, capture, maxSide = 1280, initialUrl,
}: {
  name: string; label: string; required?: boolean; hint?: string;
  capture?: "user" | "environment"; maxSide?: number; initialUrl?: string | null;
}) {
  const [preview, setPreview] = useState<string | null>(initialUrl ?? null);
  const [busy, setBusy] = useState(false);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob: Blob = await new Promise((res) => canvas.toBlob((b) => res(b!), "image/jpeg", 0.82));
      const compressed = new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
      const dt = new DataTransfer();
      dt.items.add(compressed);
      input.files = dt.files;
      setPreview(URL.createObjectURL(compressed));
    } catch {
      setPreview(URL.createObjectURL(file));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <label className="label">{label}{required && <span className="text-alert-600"> *</span>}</label>
      <div className="flex items-center gap-3">
        {preview ? (
          <img src={preview} alt="" className="h-20 w-20 rounded-xl border object-cover" />
        ) : (
          <div className="flex h-20 w-20 items-center justify-center rounded-xl border border-dashed border-slate-300 text-xs text-slate-400">Sin imagen</div>
        )}
        <input type="file" name={name} accept="image/*" capture={capture} required={required && !initialUrl} onChange={onChange}
          className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:font-semibold file:text-brand-700" />
      </div>
      {busy && <p className="hint">Comprimiendo imagen…</p>}
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}
