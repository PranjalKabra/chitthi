import type { MealSnap } from "@/core/types";
import { getSupabaseAdmin } from "./supabaseClient";
import { getSignedMealUrls } from "@/lib/storage/mealStorage";

type MealRow = {
  id: string;
  family_id: string;
  member_id: string;
  photo_path: string;
  caption: string | null;
  created_at: string;
};

export async function createMealSnap(input: {
  familyId: string;
  memberId: string;
  photoPath: string;
  caption?: string | null;
}): Promise<MealRow> {
  const db = getSupabaseAdmin();
  const { data, error } = await db
    .from("meal_snaps")
    .insert({
      family_id: input.familyId,
      member_id: input.memberId,
      photo_path: input.photoPath,
      caption: input.caption?.trim() || null,
    })
    .select("*")
    .single();

  if (error) throw error;
  return data as MealRow;
}

export async function listRecentMealSnaps(
  familyId: string,
  limit = 12
): Promise<MealSnap[]> {
  const db = getSupabaseAdmin();

  const [mealsRes, membersRes] = await Promise.all([
    db
      .from("meal_snaps")
      .select("*")
      .eq("family_id", familyId)
      .order("created_at", { ascending: false })
      .limit(limit),
    db
      .from("members")
      .select("id, name, city")
      .eq("family_id", familyId),
  ]);

  if (mealsRes.error) throw mealsRes.error;
  if (membersRes.error) throw membersRes.error;

  const rows = (mealsRes.data ?? []) as MealRow[];
  if (rows.length === 0) return [];

  const memberMap = new Map(
    (membersRes.data ?? []).map((m) => [
      m.id as string,
      { name: m.name as string, city: m.city as string | null },
    ])
  );
  const urlMap = await getSignedMealUrls(rows.map((r) => r.photo_path));

  return rows.map((r) => {
    const member = memberMap.get(r.member_id) ?? { name: "Family", city: null };
    return {
      id: r.id,
      familyId: r.family_id,
      memberId: r.member_id,
      memberName: member.name,
      memberCity: member.city,
      photoPath: r.photo_path,
      photoUrl: urlMap.get(r.photo_path) ?? "",
      caption: r.caption,
      createdAt: r.created_at,
    };
  });
}