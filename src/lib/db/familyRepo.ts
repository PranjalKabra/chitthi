import type { Family, Member, MemberRole, PresenceMode } from "@/core/types";
import { getSupabaseAdmin } from "./supabaseClient";

type FamilyRow = {
  id: string;
  keyword: string;
  display_name: string;
  password_hash: string;
  invite_token: string;
  created_at: string;
};

type MemberRow = {
  id: string;
  family_id: string;
  name: string;
  role: MemberRole;
  city: string | null;
  preferred_lang: string;
  presence_mode: PresenceMode;
  presence_since: string;
  presence_until: string | null;
  voice_clone_consent: boolean;
  created_at: string;
};

const toFamily = (r: FamilyRow): Family => ({
  id: r.id,
  keyword: r.keyword,
  displayName: r.display_name,
  inviteToken: r.invite_token,
  createdAt: r.created_at,
});

const toMember = (r: MemberRow): Member => ({
  id: r.id,
  familyId: r.family_id,
  name: r.name,
  role: r.role,
  city: r.city,
  preferredLang: r.preferred_lang,
  presenceMode: r.presence_mode,
  presenceSince: r.presence_since,
  presenceUntil: r.presence_until,
  voiceCloneConsent: r.voice_clone_consent,
  createdAt: r.created_at,
});

export async function findFamilyByKeyword(keyword: string) {
  const db = getSupabaseAdmin();
  const { data, error } = await db
    .from("families")
    .select("*")
    .eq("keyword", keyword.trim().toLowerCase())
    .maybeSingle();
  if (error) throw error;
  return data ? { family: toFamily(data), passwordHash: data.password_hash } : null;
}

export async function findFamilyByInviteToken(token: string) {
  const db = getSupabaseAdmin();
  const { data, error } = await db
    .from("families")
    .select("*")
    .eq("invite_token", token)
    .maybeSingle();
  if (error) throw error;
  return data ? toFamily(data) : null;
}

export async function createFamily(input: {
  keyword: string;
  displayName: string;
  passwordHash: string;
  inviteToken: string;
}): Promise<Family> {
  const db = getSupabaseAdmin();
  const { data, error } = await db
    .from("families")
    .insert({
      keyword: input.keyword.trim().toLowerCase(),
      display_name: input.displayName.trim(),
      password_hash: input.passwordHash,
      invite_token: input.inviteToken,
    })
    .select("*")
    .single();
  if (error) throw error;
  return toFamily(data);
}

export async function createMember(input: {
  familyId: string;
  name: string;
  role?: MemberRole;
  city?: string | null;
  preferredLang?: string;
}): Promise<Member> {
  const db = getSupabaseAdmin();
  const { data, error } = await db
    .from("members")
    .insert({
      family_id: input.familyId,
      name: input.name.trim(),
      role: input.role ?? "member",
      city: input.city?.trim() || null,
      preferred_lang: input.preferredLang ?? "en-IN",
    })
    .select("*")
    .single();
  if (error) throw error;
  return toMember(data);
}

export async function listFamilyMembers(familyId: string): Promise<Member[]> {
  const db = getSupabaseAdmin();
  const { data, error } = await db
    .from("members")
    .select("id, family_id, name, role, city, preferred_lang, presence_mode, presence_since, presence_until, voice_clone_consent, created_at")
    .eq("family_id", familyId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []).map(toMember);
}

export async function updateMemberPresence(input: {
  memberId: string;
  familyId: string;
  mode: PresenceMode;
  until: string | null;
}): Promise<Member> {
  const db = getSupabaseAdmin();
  const { data, error } = await db
    .from("members")
    .update({
      presence_mode: input.mode,
      presence_since: new Date().toISOString(),
      presence_until: input.until,
    })
    .eq("id", input.memberId)
    .eq("family_id", input.familyId)
    .select("*")
    .single();
  if (error) throw error;
  return toMember(data);
}

export async function findFamilyById(familyId: string): Promise<Family | null> {
  const db = getSupabaseAdmin();
  const { data, error } = await db
    .from("families")
    .select("*")
    .eq("id", familyId)
    .maybeSingle();
  if (error) throw error;
  return data ? toFamily(data) : null;
}

export async function findMemberById(
  familyId: string,
  memberId: string
): Promise<Member | null> {
  const db = getSupabaseAdmin();
  const { data, error } = await db
    .from("members")
    .select(
      "id, family_id, name, role, city, preferred_lang, presence_mode, presence_since, presence_until, voice_clone_consent, created_at"
    )
    .eq("family_id", familyId)
    .eq("id", memberId)
    .maybeSingle();
  if (error) throw error;
  return data ? toMember(data) : null;
}

export async function saveMemberVoiceClone(input: {
  familyId: string;
  memberId: string;
  sarvamVoiceId: string;
}): Promise<void> {
  const db = getSupabaseAdmin();
  const { error } = await db
    .from("members")
    .update({
      voice_clone_consent: true,
      sarvam_voice_id: input.sarvamVoiceId,
    })
    .eq("family_id", input.familyId)
    .eq("id", input.memberId);
  if (error) throw error;
}

/** Server-only! Never return `sarvam_voice_id` to browser JSON. */
export async function getMemberVoiceId(
  familyId: string,
  memberId: string
): Promise<string | null> {
  const db = getSupabaseAdmin();
  const { data, error } = await db
    .from("members")
    .select("sarvam_voice_id, voice_clone_consent")
    .eq("family_id", familyId)
    .eq("id", memberId)
    .maybeSingle();
  if (error) throw error;
  if (!data || !data.voice_clone_consent || !data.sarvam_voice_id) return null;
  return data.sarvam_voice_id as string;
}