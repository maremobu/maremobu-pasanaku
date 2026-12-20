"use client";
import { createGroup } from "@/app/actions/groups";
import { GroupForm } from "@/components/group-form";

export function NewGroupForm() {
  return <GroupForm action={createGroup} submitLabel="Crear pasanaku" pendingLabel="Creando…" />;
}
