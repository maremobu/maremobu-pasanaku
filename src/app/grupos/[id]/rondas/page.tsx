import Link from "next/link";
import { getGroupAccess, potAmount } from "@/lib/groups";
import { db } from "@/lib/db";
import { bs, fecha } from "@/lib/format";
import { fileUrl } from "@/lib/storage";
import { Avatar } from "@/components/avatar";
import { memberName, memberPhoto } from "@/lib/members";

const ST = { PENDIENTE: ["Próxima", "bg-slate-100 text-slate-600"], EN_CURSO: ["En curso", "bg-yellow-100 text-yellow-800"], ENTREGADA: ["Entregada ✔", "bg-emerald-100 text-emerald-800"] } as const;

export default async function Rounds({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { group, me } = await getGroupAccess(id);
  const rounds = await db.round.findMany({
    where: { groupId: id }, orderBy: { number: "asc" },
    include: { recipient: { include: { user: true } }, contributions: true },
  });
  if (rounds.length === 0) return <div className="card text-sm text-slate-600">Las rondas se generan cuando el organizador inicia el pasanaku después del sorteo.</div>;
  return (
    <ul className="space-y-2">
      {rounds.map((r) => {
        const [label, cls] = ST[r.status];
        const ok = r.contributions.filter((c) => c.status === "CONFIRMADO").length;
        const mine = me && r.contributions.find((c) => c.membershipId === me.id);
        return (
          <li key={r.id}>
            <Link href={`/grupos/${id}/rondas/${r.number}`} className={`card flex items-center gap-3 hover:border-brand-500 ${r.recipientId === me?.id ? "border-gold-400" : ""}`}>
              <span className="w-10 text-center font-mono text-lg font-bold text-slate-400">#{r.number}</span>
              <Avatar src={fileUrl(memberPhoto(r.recipient))} name={memberName(r.recipient)} size={44} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{memberName(r.recipient)}{r.recipientId === me?.id && " (tú)"}</p>
                <p className="text-xs text-slate-500">{fecha(r.dueAt)} · {bs(potAmount(group))} · {ok}/{r.contributions.length} pagos</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <span className={`badge ${cls}`}>{label}</span>
                {mine && mine.status !== "CONFIRMADO" && r.status !== "PENDIENTE" && <span className="badge bg-red-100 text-red-700">Debes</span>}
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
