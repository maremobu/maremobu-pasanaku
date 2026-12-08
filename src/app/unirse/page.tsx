import { requireUser } from "@/lib/session";
import { JoinCodeForm } from "./join-code-form";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";

export const metadata = { title: "Unirme a un pasanaku" };

export default async function Page({ searchParams }: { searchParams: Promise<{ codigo?: string }> }) {
  const { codigo } = await searchParams;
  if (!(await getCurrentUser())) redirect(`/registro?next=${encodeURIComponent(`/unirse${codigo ? `?codigo=${codigo}` : ""}`)}`);
  await requireUser();
  return (
    <div className="mx-auto max-w-sm space-y-4">
      <h1 className="h1">Unirme a un pasanaku</h1>
      <JoinCodeForm code={codigo} />
    </div>
  );
}
