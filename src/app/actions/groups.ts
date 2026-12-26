"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getGroupAccess, requireOrganizer } from "@/lib/groups";
import { randomCode, randomToken, fairIndex } from "@/lib/codes";
import { normalizePhone, parseBoliviaDateTime } from "@/lib/format";
import { memberName, memberPhone, pendingCiMembers, pendingCiError } from "@/lib/members";
import { addPeriods } from "@/lib/schedule";
import { deleteFile } from "@/lib/storage";
import { isLimited, recordAttempt, MIN, TOO_MANY } from "@/lib/ratelimit";
import { subscriptionState, TRIAL_DAYS } from "@/lib/settings";
import type { ActionState } from "@/components/form-bits";
import type { FrequencyUnit, JoinMode } from "@/generated/prisma/enums";

const UNITS: FrequencyUnit[] = ["MINUTOS", "HORAS", "DIAS", "SEMANAS", "MESES"];
const MODES: JoinMode[] = ["CODIGO", "INVITACION", "AMBOS"];

const err = (e: unknown): ActionState => ({ error: e instanceof Error ? e.message : "Ocurrió un error." });
const refresh = (id: string) => revalidatePath(`/grupos/${id}`, "layout");

async function uniqueJoinCode() {
  for (let i = 0; i < 10; i++) {
    const code = randomCode(6);
    if (!(await db.group.findUnique({ where: { joinCode: code } }))) return code;
  }
  throw new Error("No se pudo generar el código. Intenta de nuevo.");
}

/** Lee y valida los campos del formulario del grupo (crear y editar). */
function readGroupFields(form: FormData) {
  const has = (k: string) => form.has(k);
  const f = {
    name: String(form.get("name") ?? "").trim().replace(/\s+/g, " "),
    description: String(form.get("description") ?? "").trim().slice(0, 1000) || null,
    amount: has("contributionAmount") ? Number(form.get("contributionAmount")) : null,
    slots: has("slots") ? Number(form.get("slots")) : null,
    frequencyValue: has("frequencyValue") ? Number(form.get("frequencyValue")) : null,
    frequencyUnit: has("frequencyUnit") ? (String(form.get("frequencyUnit")) as FrequencyUnit) : null,
    lateFee: has("lateFeeAmount") ? Number(form.get("lateFeeAmount") || 0) : null,
    graceValue: has("graceValue") ? Number(form.get("graceValue") || 0) : null,
    graceUnit: has("graceUnit") ? (String(form.get("graceUnit") || "HORAS") as FrequencyUnit) : null,
    joinMode: has("joinMode") ? (String(form.get("joinMode")) as JoinMode) : null,
    requireCi: form.get("requireCi") === "on",
    minTrustScore: has("minTrustScore") ? Number(form.get("minTrustScore") || 0) : null,
    startAt: has("startAt") ? parseBoliviaDateTime(String(form.get("startAt") ?? "")) : undefined,
  };
  let error: string | null = null;
  if (f.name.length < 3 || f.name.length > 80) error = "Ponle un nombre al grupo (3 a 80 letras).";
  else if (f.amount !== null && !(f.amount > 0 && f.amount <= 1_000_000)) error = "La cuota debe ser mayor a 0 Bs.";
  else if (f.slots !== null && (!Number.isInteger(f.slots) || f.slots < 2 || f.slots > 100)) error = "El grupo debe tener entre 2 y 100 participantes.";
  else if (f.frequencyValue !== null && (!Number.isInteger(f.frequencyValue) || f.frequencyValue < 1 || f.frequencyValue > 1000)) error = "La frecuencia debe ser un número entero mayor a 0.";
  else if ((f.frequencyUnit && !UNITS.includes(f.frequencyUnit)) || (f.graceUnit && !UNITS.includes(f.graceUnit))) error = "Unidad de tiempo inválida.";
  else if ((f.lateFee !== null && !(f.lateFee >= 0 && f.lateFee <= 1_000_000)) || (f.graceValue !== null && !(Number.isInteger(f.graceValue) && f.graceValue >= 0))) error = "La multa y la tolerancia no pueden ser negativas.";
  else if (f.joinMode && !MODES.includes(f.joinMode)) error = "Elige cómo ingresan los participantes.";
  else if (f.minTrustScore !== null && !(Number.isInteger(f.minTrustScore) && f.minTrustScore >= 0 && f.minTrustScore <= 100)) error = "La confianza mínima va de 0 a 100.";
  return { f, error };
}

export async function createGroup(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const sub = subscriptionState(user);
  if (!sub.active) return { error: "Tu suscripción venció. Renueva por USD 2 al mes para crear grupos." };
  const { f, error } = readGroupFields(form);
  if (error) return { error };
  if (f.amount === null || f.slots === null || f.frequencyValue === null || !f.frequencyUnit || !f.joinMode) return { error: "Completa los datos del grupo." };

  if (sub.neverStarted) {
    await db.user.update({ where: { id: user.id }, data: { trialEndsAt: new Date(Date.now() + TRIAL_DAYS * 86_400_000) } });
  }

  const group = await db.group.create({
    data: {
      name: f.name, description: f.description, organizerId: user.id,
      contributionAmount: f.amount, slots: f.slots, frequencyValue: f.frequencyValue, frequencyUnit: f.frequencyUnit,
      lateFeeAmount: f.lateFee ?? 0, graceValue: f.graceValue ?? 0, graceUnit: f.graceUnit ?? "HORAS",
      joinMode: f.joinMode, requireCi: f.requireCi, minTrustScore: f.minTrustScore ?? 0,
      startAt: f.startAt ?? null, joinCode: await uniqueJoinCode(),
      memberships: { create: { userId: user.id, isOrganizer: true, turnNumber: 1, reserved: true } },
    },
  });
  redirect(`/grupos/${group.id}`);
}

/** El organizador corrige su grupo. Lo que se puede cambiar depende de la etapa. */
export async function editGroup(_: ActionState, form: FormData): Promise<ActionState> {
  const groupId = String(form.get("groupId"));
  try {
    const { group } = await requireOrganizer(groupId);
    const { f, error } = readGroupFields(form);
    if (error) return { error };
    const st = group.status;
    const confirmed = await db.contribution.count({ where: { round: { groupId }, status: "CONFIRMADO" } });
    const data: Record<string, unknown> = { name: f.name, description: f.description };
    let reschedule = false;

    if (st === "INSCRIPCION" || st === "SORTEO" || st === "ACTIVO") {
      if (f.lateFee !== null) data.lateFeeAmount = f.lateFee;
      if (f.graceValue !== null) data.graceValue = f.graceValue;
      if (f.graceUnit) data.graceUnit = f.graceUnit;
      if (f.amount !== null && Number(group.contributionAmount) !== f.amount) {
        if (confirmed > 0) return { error: "La cuota ya no se puede cambiar: hay pagos confirmados." };
        data.contributionAmount = f.amount;
      }
      if (f.frequencyValue !== null) data.frequencyValue = f.frequencyValue;
      if (f.frequencyUnit) data.frequencyUnit = f.frequencyUnit;
      if (f.startAt !== undefined) {
        if (st === "ACTIVO" && !f.startAt) return { error: "El pasanaku ya empezó: indica la fecha del primer pago." };
        data.startAt = f.startAt;
      }
      reschedule = st === "ACTIVO";
    }
    if (st === "INSCRIPCION" || st === "SORTEO") {
      if (f.joinMode) data.joinMode = f.joinMode;
      data.requireCi = f.requireCi;
      if (f.minTrustScore !== null) data.minTrustScore = f.minTrustScore;
    }
    if (st === "INSCRIPCION" && f.slots !== null) {
      if (f.slots < group.memberships.length) return { error: `Ya hay ${group.memberships.length} participantes: los turnos no pueden ser menos.` };
      data.slots = f.slots;
    }

    await db.$transaction(async (tx) => {
      const g = await tx.group.update({ where: { id: groupId }, data });
      if (st === "INSCRIPCION" && f.slots !== null) {
        await tx.membership.updateMany({ where: { groupId, turnNumber: { gt: f.slots } }, data: { turnNumber: null, reserved: false } });
      }
      if (data.contributionAmount !== undefined && st === "ACTIVO") {
        await tx.contribution.updateMany({ where: { round: { groupId }, status: { not: "CONFIRMADO" } }, data: { amount: g.contributionAmount } });
      }
      if (reschedule && g.startAt) {
        const rounds = await tx.round.findMany({ where: { groupId, status: { not: "ENTREGADA" } } });
        for (const r of rounds) {
          await tx.round.update({ where: { id: r.id }, data: { dueAt: addPeriods(g.startAt, g.frequencyValue, g.frequencyUnit, r.number - 1) } });
        }
      }
    });
  } catch (e) {
    return err(e);
  }
  refresh(groupId);
  redirect(`/grupos/${groupId}`);
}

/**
 * Elimina un grupo creado por error o de prueba. Para proteger a los participantes,
 * no se puede si otras personas con cuenta ya tienen pagos confirmados o pozos entregados en él.
 */
export async function deleteGroup(_: ActionState, form: FormData): Promise<ActionState> {
  const groupId = String(form.get("groupId"));
  try {
    const { group, isOrganizer, isAdmin } = await getGroupAccess(groupId);
    if (!isOrganizer && !isAdmin) return { error: "Solo el organizador puede eliminar el grupo." };
    if (String(form.get("confirm") ?? "").trim().toUpperCase() !== "ELIMINAR") return { error: "Escribe ELIMINAR para confirmar." };
    const otherAccounts = group.memberships.some((m) => m.userId && m.userId !== group.organizerId);
    const [confirmed, delivered] = await Promise.all([
      db.contribution.count({ where: { round: { groupId }, status: "CONFIRMADO" } }),
      db.round.count({ where: { groupId, status: "ENTREGADA" } }),
    ]);
    if (!isAdmin && otherAccounts && (confirmed > 0 || delivered > 0)) {
      return { error: "Este grupo tiene pagos o entregas registrados de participantes con cuenta. Para protegerlos no se puede eliminar. Si necesitas cerrarlo, escríbenos." };
    }
    const rounds = await db.round.findMany({ where: { groupId }, select: { recipientQrKey: true, contributions: { select: { receiptKey: true } } } });
    const files = rounds.flatMap((r) => [r.recipientQrKey, ...r.contributions.map((c) => c.receiptKey)]).filter((k): k is string => !!k);
    const events = await db.trustEvent.findMany({ where: { groupId } });
    await db.$transaction(async (tx) => {
      // Deshacer la confianza ganada o perdida en este grupo
      const byUser = new Map<string, number>();
      for (const e of events) byUser.set(e.userId, (byUser.get(e.userId) ?? 0) + e.delta);
      for (const [userId, delta] of byUser) {
        const u = await tx.user.findUnique({ where: { id: userId }, select: { trustScore: true } });
        if (u) await tx.user.update({ where: { id: userId }, data: { trustScore: Math.max(0, Math.min(100, u.trustScore - delta)) } });
      }
      await tx.trustEvent.deleteMany({ where: { groupId } });
      await tx.round.deleteMany({ where: { groupId } });
      await tx.group.delete({ where: { id: groupId } });
    });
    await Promise.all(files.map((k) => deleteFile(k).catch(() => undefined)));
  } catch (e) {
    return err(e);
  }
  redirect("/panel?eliminado=1");
}
/** Valida si el usuario puede entrar al grupo. */
async function checkCanJoin(groupId: string, userId: string) {
  const [group, user] = await Promise.all([
    db.group.findUnique({ where: { id: groupId }, include: { _count: { select: { memberships: true } } } }),
    db.user.findUniqueOrThrow({ where: { id: userId } }),
  ]);
  if (!group) throw new Error("El grupo no existe.");
  if (await db.membership.findUnique({ where: { groupId_userId: { groupId, userId } } })) return { group, already: true };
  if (group.status !== "INSCRIPCION") throw new Error("Este grupo ya cerró sus inscripciones.");
  if (group._count.memberships >= group.slots) throw new Error("El grupo ya está completo.");
  if (!user.photoKey) throw new Error("Debes subir tu foto en tu perfil antes de unirte.");
  // Con CI exigido: basta con haber subido el CI; el organizador lo revisa dentro del grupo
  // antes del sorteo (o ya viene verificado por el administrador).
  if (group.requireCi && user.ciStatus === "SIN_CI") {
    throw new Error("Este grupo exige CI. Sube tu CI en tu perfil y vuelve a intentarlo.");
  }
  if (group.requireCi && user.ciStatus === "RECHAZADO") {
    throw new Error("Este grupo exige CI y el tuyo fue rechazado. Vuelve a subirlo en tu perfil.");
  }
  if (user.trustScore < group.minTrustScore) {
    throw new Error(`Este grupo pide una confianza mínima de ${group.minTrustScore}. La tuya es ${user.trustScore}.`);
  }
  return { group, already: false };
}

export async function joinByCode(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const code = String(form.get("code") ?? "").trim().toUpperCase().slice(0, 12);
  const key = `join:${user.id}`;
  if (await isLimited(key, 15, 15 * MIN)) return { error: TOO_MANY };
  const group = await db.group.findUnique({ where: { joinCode: code } });
  if (!group) {
    await recordAttempt(key);
    return { error: "Código no encontrado." };
  }
  if (group.joinMode === "INVITACION") return { error: "Este grupo solo acepta participantes por invitación personal." };
  try {
    const { already } = await checkCanJoin(group.id, user.id);
    if (!already) await db.membership.create({ data: { groupId: group.id, userId: user.id } });
  } catch (e) {
    return err(e);
  }
  redirect(`/grupos/${group.id}`);
}

export async function joinByInvitation(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const token = String(form.get("token") ?? "");
  const inv = await db.invitation.findUnique({ where: { token }, include: { group: true } });
  if (!inv || inv.usedAt) return { error: "La invitación no es válida o ya fue usada." };
  if (inv.group.joinMode === "CODIGO") return { error: "Este grupo usa código de ingreso, no invitaciones." };
  try {
    const { already } = await checkCanJoin(inv.groupId, user.id);
    if (!already) {
      await db.$transaction([
        db.membership.create({ data: { groupId: inv.groupId, userId: user.id } }),
        db.invitation.update({ where: { id: inv.id }, data: { usedAt: new Date(), usedById: user.id } }),
      ]);
    }
  } catch (e) {
    return err(e);
  }
  redirect(`/grupos/${inv.groupId}`);
}

export async function createInvitation(_: ActionState, form: FormData): Promise<ActionState> {
  const groupId = String(form.get("groupId"));
  try {
    const { group } = await requireOrganizer(groupId);
    if (group.joinMode === "CODIGO") return { error: "El grupo está configurado solo con código." };
    const label = String(form.get("label") ?? "").trim().slice(0, 80) || null;
    await db.invitation.create({ data: { groupId, token: randomToken(), label } });
    refresh(groupId);
    return { ok: "Invitación creada. Envíala por WhatsApp." };
  } catch (e) {
    return err(e);
  }
}

export async function revokeInvitation(form: FormData) {
  const id = String(form.get("id"));
  const inv = await db.invitation.findUniqueOrThrow({ where: { id } });
  await requireOrganizer(inv.groupId);
  if (!inv.usedAt) await db.invitation.delete({ where: { id } });
  refresh(inv.groupId);
}

export async function removeMember(form: FormData) {
  const id = String(form.get("membershipId"));
  const m = await db.membership.findUniqueOrThrow({ where: { id }, include: { group: true } });
  await requireOrganizer(m.groupId);
  if (m.isOrganizer) throw new Error("No puedes quitar al organizador.");
  if (!["INSCRIPCION", "SORTEO"].includes(m.group.status)) throw new Error("Ya no se pueden quitar participantes.");
  await db.$transaction(async (tx) => {
    await tx.drawEvent.deleteMany({ where: { groupId: m.groupId, membershipId: id } });
    await tx.membership.delete({ where: { id } });
    if (m.group.status === "SORTEO") {
      // En el sorteo los cupos son iguales a los participantes: al quitar uno se ajustan.
      const n = await tx.membership.count({ where: { groupId: m.groupId } });
      await tx.group.update({ where: { id: m.groupId }, data: { slots: n } });
      await tx.membership.updateMany({ where: { groupId: m.groupId, turnNumber: { gt: n } }, data: { turnNumber: null, reserved: false } });
    }
  });
  refresh(m.groupId);
}

/** Lee líneas "Nombre, celular" (el celular es opcional). */
function parseGuestLines(raw: string) {
  const out: { name: string; phone: string | null; badPhone: boolean; line: string }[] = [];
  for (const line of raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)) {
    // Todo lo que esté al final y parezca número se toma como celular
    const m = line.match(/^(.*?)[\s,;:–-]*(\+?\d[\d\s-]*)?$/);
    const name = (m?.[1] ?? line).trim().replace(/\s+/g, " ");
    const rawPhone = m?.[2]?.trim() ?? "";
    const phone = rawPhone ? normalizePhone(rawPhone) : null;
    out.push({ name, phone, badPhone: !!rawPhone && !phone, line });
  }
  return out;
}

/** El organizador anota participantes a mano (sin que tengan cuenta). Uno por línea. */
export async function addGuests(_: ActionState, form: FormData): Promise<ActionState> {
  const groupId = String(form.get("groupId"));
  try {
    const { group } = await requireOrganizer(groupId);
    if (group.status !== "INSCRIPCION") return { error: "Solo se pueden anotar participantes durante la inscripción." };
    const rows = parseGuestLines(String(form.get("guests") ?? ""));
    if (rows.length === 0) return { error: "Escribe al menos un nombre." };
    if (rows.length > 100) return { error: "Máximo 100 personas a la vez." };
    for (const r of rows) {
      if (r.name.length < 3 || r.name.length > 80 || /\d/.test(r.name)) return { error: `Nombre inválido en: "${r.line}".` };
      if (r.badPhone) return { error: `Celular inválido en: "${r.line}". Usa 8 dígitos (5…, 6… o 7…).` };
    }
    const free = group.slots - group.memberships.length;
    if (rows.length > free) {
      return { error: `Solo quedan ${free} cupo(s) y quieres anotar ${rows.length}. Aumenta los turnos en "Editar grupo" o anota menos.` };
    }
    const phones = new Set(group.memberships.map((m) => memberPhone(m)).filter(Boolean));
    for (const r of rows) {
      if (r.phone && phones.has(r.phone)) return { error: `El celular de "${r.name}" ya está en el grupo.` };
      if (r.phone) phones.add(r.phone);
    }
    await db.membership.createMany({ data: rows.map((r) => ({ groupId, guestName: r.name, guestPhone: r.phone })) });
    refresh(groupId);
    return { ok: rows.length === 1 ? `${rows[0]!.name} fue anotado.` : `${rows.length} participantes anotados.` };
  } catch (e) {
    return err(e);
  }
}

/** Corrige el nombre o el celular de un participante anotado a mano. */
export async function updateGuest(_: ActionState, form: FormData): Promise<ActionState> {
  const id = String(form.get("membershipId"));
  try {
    const m = await db.membership.findUnique({ where: { id } });
    if (!m || m.userId) return { error: "Participante no encontrado." };
    const { group } = await requireOrganizer(m.groupId);
    const name = String(form.get("name") ?? "").trim().replace(/\s+/g, " ");
    const rawPhone = String(form.get("phone") ?? "").trim();
    const phone = rawPhone ? normalizePhone(rawPhone) : null;
    if (name.length < 3 || name.length > 80 || /\d/.test(name)) return { error: "Escribe el nombre completo (sin números)." };
    if (rawPhone && !phone) return { error: "Celular inválido. Usa 8 dígitos (5…, 6… o 7…)." };
    if (phone && group.memberships.some((x) => x.id !== id && memberPhone(x) === phone)) return { error: "Ese celular ya está en el grupo." };
    await db.membership.update({ where: { id }, data: { guestName: name, guestPhone: phone } });
    refresh(m.groupId);
    return { ok: "Datos actualizados." };
  } catch (e) {
    return err(e);
  }
}

export async function leaveGroup(form: FormData) {
  const groupId = String(form.get("groupId"));
  const { me, group } = await getGroupAccess(groupId);
  if (!me || me.isOrganizer || group.status !== "INSCRIPCION") return;
  await db.membership.delete({ where: { id: me.id } });
  redirect("/panel");
}

/**
 * El organizador revisa el CI de un participante. La revisión vale SOLO en este grupo:
 * no cambia el estado global del CI (eso lo hace únicamente el administrador).
 */
export async function verifyCi(form: FormData) {
  const membershipId = String(form.get("membershipId"));
  const groupId = String(form.get("groupId"));
  const approve = form.get("decision") === "aprobar";
  await requireOrganizer(groupId);
  const target = await db.membership.findUnique({ where: { id: membershipId }, include: { user: true } });
  if (!target || target.groupId !== groupId || !target.user) throw new Error("Esa persona no está en tu grupo.");
  if (target.user.ciStatus === "SIN_CI") throw new Error("Esa persona todavía no subió su CI.");
  await db.membership.update({
    where: { id: membershipId },
    data: { ciGroupStatus: approve ? "VERIFICADO" : "RECHAZADO", ciGroupReviewedAt: new Date() },
  });
  refresh(groupId);
}

export async function closeRegistration(form: FormData) {
  const groupId = String(form.get("groupId"));
  const { group } = await requireOrganizer(groupId);
  if (group.status !== "INSCRIPCION") return;
  const n = group.memberships.length;
  if (n < 2) throw new Error("Se necesitan al menos 2 participantes.");
  if (pendingCiMembers(group).length > 0) return; // la página muestra a quiénes falta revisar
  // Si hay menos inscritos que cupos, los cupos se ajustan a los inscritos.
  await db.group.update({ where: { id: groupId }, data: { status: "SORTEO", slots: n } });
  // Liberar reservas que excedan el nuevo número de cupos
  await db.membership.updateMany({ where: { groupId, turnNumber: { gt: n } }, data: { turnNumber: null, reserved: false } });
  refresh(groupId);
}

export async function reopenRegistration(form: FormData) {
  const groupId = String(form.get("groupId"));
  const { group } = await requireOrganizer(groupId);
  if (group.status !== "SORTEO" || (await db.drawEvent.count({ where: { groupId } })) > 0) return;
  await db.group.update({ where: { id: groupId }, data: { status: "INSCRIPCION" } });
  refresh(groupId);
}

/** Reserva (o libera) un número de turno para un participante antes del sorteo. */
export async function reserveTurn(_: ActionState, form: FormData): Promise<ActionState> {
  const groupId = String(form.get("groupId"));
  const membershipId = String(form.get("membershipId"));
  const raw = String(form.get("turnNumber") ?? "");
  try {
    const { group } = await requireOrganizer(groupId);
    if (!["INSCRIPCION", "SORTEO"].includes(group.status)) return { error: "El sorteo ya terminó." };
    const m = group.memberships.find((x) => x.id === membershipId);
    if (!m) return { error: "Participante no encontrado." };
    if (m.turnNumber && !m.reserved) return { error: "Ese turno salió en la ruleta y no se puede cambiar." };
    if (raw === "") {
      await db.membership.update({ where: { id: m.id }, data: { turnNumber: null, reserved: false } });
    } else {
      const turn = Number(raw);
      if (!Number.isInteger(turn) || turn < 1 || turn > group.slots) return { error: `El turno debe estar entre 1 y ${group.slots}.` };
      const taken = group.memberships.find((x) => x.turnNumber === turn && x.id !== m.id);
      if (taken) return { error: `El número ${turn} ya es de ${memberName(taken)}.` };
      await db.membership.update({ where: { id: m.id }, data: { turnNumber: turn, reserved: true } });
    }
    refresh(groupId);
    return { ok: "Reserva guardada." };
  } catch (e) {
    return err(e);
  }
}

/** Gira la ruleta: sortea el siguiente número libre entre quienes aún no tienen turno. */
export async function spinRoulette(groupId: string): Promise<ActionState> {
  try {
    const { group } = await requireOrganizer(groupId);
    if (group.status !== "SORTEO") return { error: "Primero cierra las inscripciones." };
    const ciPend = pendingCiMembers(group);
    if (ciPend.length > 0) return { error: pendingCiError(ciPend) };
    const used = new Set(group.memberships.map((m) => m.turnNumber).filter((t): t is number => t !== null));
    const nextTurn = Array.from({ length: group.slots }, (_, i) => i + 1).find((t) => !used.has(t));
    const candidates = group.memberships.filter((m) => m.turnNumber === null);
    if (!nextTurn || candidates.length === 0) return { error: "Ya no quedan números por sortear." };
    const { index, hex } = fairIndex(candidates.length);
    const winner = candidates[index]!;
    await db.$transaction([
      db.membership.update({ where: { id: winner.id }, data: { turnNumber: nextTurn, reserved: false } }),
      db.drawEvent.create({
        data: { groupId, turnNumber: nextTurn, membershipId: winner.id, candidates: candidates.map((c) => c.id), randomValue: hex },
      }),
    ]);
    refresh(groupId);
    return { ok: `Turno ${nextTurn}: ${memberName(winner)}` };
  } catch (e) {
    return err(e);
  }
}

/** Reinicia el sorteo (borra lo sorteado, mantiene las reservas). */
export async function resetDraw(form: FormData) {
  const groupId = String(form.get("groupId"));
  const { group } = await requireOrganizer(groupId);
  if (group.status !== "SORTEO") return;
  await db.$transaction([
    db.membership.updateMany({ where: { groupId, reserved: false }, data: { turnNumber: null } }),
    db.drawEvent.deleteMany({ where: { groupId } }),
  ]);
  refresh(groupId);
}

/** Genera las rondas y arranca el pasanaku. */
export async function startPasanaku(_: ActionState, form: FormData): Promise<ActionState> {
  const groupId = String(form.get("groupId"));
  try {
    const { group } = await requireOrganizer(groupId);
    if (group.status !== "SORTEO") return { error: "El grupo no está en etapa de sorteo." };
    const ciPend = pendingCiMembers(group);
    if (ciPend.length > 0) return { error: pendingCiError(ciPend) };
    const startAt = parseBoliviaDateTime(String(form.get("startAt") ?? "")) ?? group.startAt;
    if (!startAt) return { error: "Indica la fecha y hora del primer pago." };
    const members = group.memberships;
    if (members.some((m) => m.turnNumber === null) || members.length !== group.slots) {
      return { error: "Todos los participantes deben tener número de turno." };
    }
    const amount = group.contributionAmount;
    await db.$transaction(async (tx) => {
      for (const m of [...members].sort((a, b) => a.turnNumber! - b.turnNumber!)) {
        const n = m.turnNumber!;
        await tx.round.create({
          data: {
            groupId, number: n, recipientId: m.id,
            dueAt: addPeriods(startAt, group.frequencyValue, group.frequencyUnit, n - 1),
            status: n === 1 ? "EN_CURSO" : "PENDIENTE",
            contributions: {
              create: members.filter((x) => x.id !== m.id).map((x) => ({ membershipId: x.id, amount })),
            },
          },
        });
      }
      await tx.group.update({ where: { id: groupId }, data: { status: "ACTIVO", startAt } });
    });
  } catch (e) {
    return err(e);
  }
  redirect(`/grupos/${groupId}`);
}
