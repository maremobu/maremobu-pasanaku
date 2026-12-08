export function trustLevel(score: number) {
  if (score >= 85) return { label: "Excelente", color: "bg-emerald-100 text-emerald-800", stars: 5 };
  if (score >= 70) return { label: "Confiable", color: "bg-green-100 text-green-800", stars: 4 };
  if (score >= 50) return { label: "Regular", color: "bg-yellow-100 text-yellow-800", stars: 3 };
  if (score >= 30) return { label: "En riesgo", color: "bg-orange-100 text-orange-800", stars: 2 };
  return { label: "Moroso", color: "bg-red-100 text-red-800", stars: 1 };
}
