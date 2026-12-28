import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { findFamilyById, listFamilyMembers } from "@/lib/db/familyRepo";
import { listRecentMealSnaps } from "@/lib/db/mealRepo";
import { getSupabaseAdmin } from "@/lib/db/supabaseClient";
import { isLetterDelivered } from "@/core/rules/delivery";
import { analyzeWeekWithPrism } from "@/lib/sarvam/prism";
import { generateSundayEdition } from "@/lib/sarvam/digest";

export async function POST() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  try {
    const db = getSupabaseAdmin();
    const weekAgoIso = new Date(Date.now() - 7 * 86_400_000).toISOString();

    const [family, members, meals, lettersRes] = await Promise.all([
      findFamilyById(session.familyId),
      listFamilyMembers(session.familyId),
      listRecentMealSnaps(session.familyId, 6),
      db
        .from("letters")
        .select("id, sender_id, subject, body, delivery_type, deliver_at, milestone_label, created_at")
        .eq("family_id", session.familyId)
        .gte("created_at", weekAgoIso)
        .order("created_at", { ascending: false }),
    ]);

    if (!family) {
      return NextResponse.json({ error: "Family not found" }, { status: 404 });
    }
    if (lettersRes.error) throw lettersRes.error;

    const allWeekLetters = lettersRes.data ?? [];
    const deliveredLetters = allWeekLetters.filter((l) =>
      isLetterDelivered(l.deliver_at)
    );
    const upcomingMilestones = allWeekLetters.filter(
      (l) => l.delivery_type === "milestone" && !isLetterDelivered(l.deliver_at)
    ).length;

    // Count opened envelopes for the Post Office Stats corner
    let envelopesOpened = 0;
    if (allWeekLetters.length > 0) {
      const { count } = await db
        .from("letter_recipients")
        .select("letter_id", { count: "exact", head: true })
        .in(
          "letter_id",
          allWeekLetters.map((l) => l.id)
        )
        .not("opened_at", "is", null);
      envelopesOpened = count ?? 0;
    }

    const memberNameMap = new Map(members.map((m) => [m.id, m.name]));
    const cities = Array.from(
      new Set(members.map((m) => m.city?.trim()).filter(Boolean) as string[])
    );

    const recentMeals = meals.filter(
      (m) => new Date(m.createdAt).getTime() >= Date.now() - 7 * 86_400_000
    );

    // 1. Run Sarvam Prism (fast System-1 editor mood & privacy decision)
    const digestRawText = [
      ...deliveredLetters.map((l) => `${l.subject ?? ""}: ${l.body}`),
      ...recentMeals.map((m) => m.caption ?? ""),
    ]
      .join("\n")
      .trim();

    const mood = await analyzeWeekWithPrism(digestRawText);

    // 2. Run Sarvam 105B Conversations to write the vintage broadsheet edition
    const copy = await generateSundayEdition({
      familyName: family.displayName,
      cities,
      letters: deliveredLetters.slice(0, 10).map((l) => ({
        senderName: memberNameMap.get(l.sender_id) ?? "Family",
        subject: l.subject,
        body: l.body,
      })),
      meals: recentMeals.slice(0, 6).map((m) => ({
        memberName: m.memberName,
        caption: m.caption,
      })),
      moodLabel: mood.label,
    });

    const dateRangeEnd = new Date();
    const dateRangeStart = new Date(Date.now() - 6 * 86_400_000);
    const fmt = (d: Date) =>
      d.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        timeZone: "Asia/Kolkata",
      });

    return NextResponse.json({
      edition: {
        familyName: family.displayName,
        familyKeyword: family.keyword,
        issueDate: new Date().toLocaleDateString("en-IN", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
          timeZone: "Asia/Kolkata",
        }),
        weekRange: `${fmt(dateRangeStart)} – ${fmt(dateRangeEnd)}`,
        cities,
        mood,
        copy,
        meals: recentMeals.slice(0, 4).map((m) => ({
          id: m.id,
          memberName: m.memberName,
          memberCity: m.memberCity,
          photoUrl: m.photoUrl,
          caption: m.caption,
        })),
        stats: {
          lettersSent: allWeekLetters.length,
          envelopesOpened,
          mealsShared: recentMeals.length,
          citiesConnected: cities.length || 1,
          upcomingMilestones,
        },
      },
    });
  } catch (err) {
    console.error("Sunday Chitthi digest error:", err);
    const msg = err instanceof Error ? err.message : "Could not print Sunday Chitthi.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
