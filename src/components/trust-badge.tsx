import { trustLevel } from "@/lib/trust-level";

export function TrustBadge({ score }: { score: number }) {
  const lvl = trustLevel(score);
  return (
    <span className={`badge ${lvl.color}`} title={`Calificación de confianza: ${score}/100`}>
      {"★".repeat(lvl.stars)}{"☆".repeat(5 - lvl.stars)} {lvl.label} · {score}
    </span>
  );
}
