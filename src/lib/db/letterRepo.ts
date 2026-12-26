import type { DeliveryType, InboxLetter, Letter, SentLetter } from "@/core/types";
import { isLetterDelivered } from "@/core/rules/delivery";
import { getSupabaseAdmin } from "./supabaseClient";

type LetterRow = {
  id: string;
  family_id: string;
  sender_id: string;
  subject: string | null;
  body: string;
  original_lang: string;
  sticker: string;
  audio_path: string | null;
  delivery_type: DeliveryType;
  deliver_at: string;
  milestone_label: string | null;
  created_at: string;
};

const toLetter = (r: LetterRow): Letter => ({
  id: r.id,
  familyId: r.family_id,
  senderId: r.sender_id,
  subject: r.subject,
  body: r.body,
  originalLang: r.original_lang,
  sticker: r.sticker,
  audioPath: r.audio_path,
  deliveryType: r.delivery_type,
  deliverAt: r.deliver_at,
  milestoneLabel: r.milestone_label,
  createdAt: r.created_at,
});

export async function createLetterWithRecipients(input: {
  familyId: string;
  senderId: string;
  subject?: string | null;
  body: string;
  originalLang: string;
  sticker: string;
  deliveryType: DeliveryType;
  deliverAt: string;
  milestoneLabel?: string | null;
  recipientIds: string[];
}): Promise<Letter> {
  const db = getSupabaseAdmin();

  // Safety: ensure every recipient actually belongs to this same family
  const { data: validMembers, error: memberErr } = await db
    .from("members")
    .select("id")
    .eq("family_id", input.familyId)
    .in("id", input.recipientIds);
  if (memberErr) throw memberErr;

  const validIds = (validMembers ?? []).map((m) => m.id);
  if (validIds.length === 0) {
    throw new Error("No valid family recipients found.");
  }

  const { data: letterRow, error: letterErr } = await db
    .from("letters")
    .insert({
      family_id: input.familyId,
      sender_id: input.senderId,
      subject: input.subject?.trim() || null,
      body: input.body,
      original_lang: input.originalLang,
      sticker: input.sticker,
      delivery_type: input.deliveryType,
      deliver_at: input.deliverAt,
      milestone_label: input.milestoneLabel?.trim() || null,
    })
    .select("*")
    .single();
  if (letterErr) throw letterErr;

  const recipientRows = validIds.map((rid) => ({
    letter_id: letterRow.id,
    recipient_id: rid,
  }));

  const { error: recErr } = await db
    .from("letter_recipients")
    .insert(recipientRows);
  if (recErr) throw recErr;

  return toLetter(letterRow as LetterRow);
}

export async function listInboxForMember(
  familyId: string,
  memberId: string
): Promise<InboxLetter[]> {
  const db = getSupabaseAdmin();

  const { data: recs, error: recErr } = await db
    .from("letter_recipients")
    .select("letter_id, opened_at")
    .eq("recipient_id", memberId);
  if (recErr) throw recErr;
  if (!recs || recs.length === 0) return [];

  const openedMap = new Map(recs.map((r) => [r.letter_id, r.opened_at as string | null]));
  const letterIds = recs.map((r) => r.letter_id);

  const { data: letterRows, error: letterErr } = await db
    .from("letters")
    .select("*")
    .eq("family_id", familyId)
    .in("id", letterIds)
    .order("deliver_at", { ascending: false });
  if (letterErr) throw letterErr;

  const { data: members, error: memErr } = await db
    .from("members")
    .select("id, name, city")
    .eq("family_id", familyId);
  if (memErr) throw memErr;

  const memberMap = new Map(
    (members ?? []).map((m) => [m.id, { name: m.name as string, city: m.city as string | null }])
  );

  return (letterRows ?? []).map((row) => {
    const letter = toLetter(row as LetterRow);
    const sender = memberMap.get(letter.senderId) ?? { name: "Family", city: null };
    const delivered = isLetterDelivered(letter.deliverAt);

    return {
      ...letter,
      // Security: never send secret body text for locked future letters!
      body: delivered ? letter.body : "",
      senderName: sender.name,
      senderCity: sender.city,
      openedAt: openedMap.get(letter.id) ?? null,
      isDelivered: delivered,
    };
  });
}

export async function listSentByMember(
  familyId: string,
  senderId: string
): Promise<SentLetter[]> {
  const db = getSupabaseAdmin();

  const { data: letterRows, error: letterErr } = await db
    .from("letters")
    .select("*")
    .eq("family_id", familyId)
    .eq("sender_id", senderId)
    .order("created_at", { ascending: false });
  if (letterErr) throw letterErr;
  if (!letterRows || letterRows.length === 0) return [];

  const letterIds = letterRows.map((l) => l.id);
  const { data: recs, error: recErr } = await db
    .from("letter_recipients")
    .select("letter_id, recipient_id, opened_at")
    .in("letter_id", letterIds);
  if (recErr) throw recErr;

  const { data: members, error: memErr } = await db
    .from("members")
    .select("id, name")
    .eq("family_id", familyId);
  if (memErr) throw memErr;

  const nameMap = new Map((members ?? []).map((m) => [m.id, m.name as string]));

  return letterRows.map((row) => {
    const letter = toLetter(row as LetterRow);
    const recipients = (recs ?? [])
      .filter((r) => r.letter_id === letter.id)
      .map((r) => ({
        id: r.recipient_id as string,
        name: nameMap.get(r.recipient_id) ?? "Family",
        openedAt: r.opened_at as string | null,
      }));
    return { ...letter, recipients };
  });
}

export async function markLetterOpened(input: {
  familyId: string;
  letterId: string;
  recipientId: string;
  allowEarlyPreview?: boolean;
}): Promise<{ openedAt: string; body: string }> {
  const db = getSupabaseAdmin();

  const { data: letterRow, error: letterErr } = await db
    .from("letters")
    .select("id, body, deliver_at")
    .eq("id", input.letterId)
    .eq("family_id", input.familyId)
    .maybeSingle();
  if (letterErr) throw letterErr;
  if (!letterRow) throw new Error("Letter not found");

  if (!input.allowEarlyPreview && !isLetterDelivered(letterRow.deliver_at)) {
    throw new Error("This envelope is still sealed until delivery time.");
  }

  // Beta-testing / demo preview: let sender/judge peek WITHOUT permanently breaking the seal
  if (input.allowEarlyPreview && !isLetterDelivered(letterRow.deliver_at)) {
    return {
      openedAt: "",
      body: letterRow.body as string,
    };
  }

  const nowIso = new Date().toISOString();
  const { data: updated, error: recErr } = await db
    .from("letter_recipients")
    .update({ opened_at: nowIso })
    .eq("letter_id", input.letterId)
    .eq("recipient_id", input.recipientId)
    .select("opened_at")
    .single();
  if (recErr) throw recErr;

  return {
    openedAt: updated.opened_at as string,
    body: letterRow.body as string,
  };
}