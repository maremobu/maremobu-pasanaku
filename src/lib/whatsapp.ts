/** Enlaces de un toque: abren WhatsApp con el mensaje ya escrito. */
export function waLink(text: string, phone?: string | null) {
  const base = phone ? `https://wa.me/${phone}` : "https://wa.me/";
  return `${base}?text=${encodeURIComponent(text)}`;
}
