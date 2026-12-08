const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sin 0/O/1/I para evitar confusiones

export function randomCode(len = 6) {
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

export function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(18));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Índice aleatorio sin sesgo en [0, n). Devuelve también el valor usado para auditoría. */
export function fairIndex(n: number): { index: number; hex: string } {
  const limit = Math.floor(0xffffffff / n) * n;
  while (true) {
    const v = crypto.getRandomValues(new Uint32Array(1))[0];
    if (v < limit) return { index: v % n, hex: v.toString(16).padStart(8, "0") };
  }
}
