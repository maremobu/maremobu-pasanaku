"use client";
import { useEffect } from "react";
import { detectSource, SOURCE_COOKIE } from "@/lib/source";

/** Guarda de dónde llegó la persona la primera vez (90 días). Una campaña explícita reemplaza a "directo". */
export function SourceTracker() {
  useEffect(() => {
    const current = document.cookie.match(new RegExp(`(?:^|; )${SOURCE_COOKIE}=([^;]*)`))?.[1];
    const found = detectSource(location.search, document.referrer, navigator.userAgent);
    if (current && !(current.startsWith("directo") && !found.startsWith("directo"))) return;
    document.cookie = `${SOURCE_COOKIE}=${encodeURIComponent(found)}; Max-Age=${90 * 86400}; Path=/; SameSite=Lax; Secure`;
  }, []);
  return null;
}
