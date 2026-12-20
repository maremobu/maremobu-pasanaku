import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { bs, periodo } from "@/lib/format";
import { InvitationForm } from "./invitation-form";

export const metadata = { title: "Invitación" };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!(await getCurrentUser())) redirect(`/registro?next=${encodeURIComponent(`/unirse/${token}`)}`);
  const inv = await db.invitation.findUnique({ where: { token }, include: { group: { include: { organizer: true } } } });
  if (!inv || inv.usedAt) return <div className="card mx-auto max-w-sm text-center">Esta invitación no es válida o ya fue usada.</div>;
  const g = inv.group;
  return (
    <div className="mx-auto max-w-sm space-y-4">
      <h1 className="h1">Te invitaron a un pasanaku</h1>
      <div className="card space-y-1">
        <h2 className="h2">{g.name}</h2>
        <p className="text-sm text-slate-600">Organiza: {g.organizer.name}</p>
        <p className="text-sm">{bs(g.contributionAmount)} {periodo(g.frequencyValue, g.frequencyUnit)} · {g.slots} participantes</p>
        {g.requireCi && <p className="text-xs text-slate-500">Requiere tu CI en el perfil; el organizador lo revisa.</p>}
      </div>
      <InvitationForm token={token} />
    </div>
  );
}
