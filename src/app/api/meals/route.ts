import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { uploadMealPhoto, getSignedMealUrls } from "@/lib/storage/mealStorage";
import { createMealSnap, listRecentMealSnaps } from "@/lib/db/mealRepo";
import { findMemberById } from "@/lib/db/familyRepo";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const MAX_BYTES = 4 * 1024 * 1024; // 4 MB (fits safely inside Vercel's 4.5 MB limit)

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  try {
    const snaps = await listRecentMealSnaps(session.familyId);
    return NextResponse.json({ snaps });
  } catch (err) {
    console.error("Load meal snaps error:", err);
    return NextResponse.json({ error: "Could not load meals." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  try {
    const form = await req.formData();
    const file = form.get("file");
    const caption = String(form.get("caption") ?? "").trim().slice(0, 120);

    if (!(file instanceof Blob) || file.size === 0) {
      return NextResponse.json({ error: "Pick a photo first." }, { status: 400 });
    }
    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Only JPG, PNG, or WebP photos are allowed." },
        { status: 400 }
      );
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Photo is too large (max 4 MB)." },
        { status: 400 }
      );
    }

    const [{ photoPath }, me] = await Promise.all([
      uploadMealPhoto({
        familyId: session.familyId,
        file,
        contentType: file.type,
        ext,
      }),
      findMemberById(session.familyId, session.memberId),
    ]);

    const row = await createMealSnap({
      familyId: session.familyId,
      memberId: session.memberId,
      photoPath,
      caption: caption || null,
    });

    const urlMap = await getSignedMealUrls([photoPath]);

    return NextResponse.json(
      {
        snap: {
          id: row.id,
          familyId: row.family_id,
          memberId: row.member_id,
          memberName: me?.name ?? "You",
          memberCity: me?.city ?? null,
          photoPath: row.photo_path,
          photoUrl: urlMap.get(photoPath) ?? "",
          caption: row.caption,
          createdAt: row.created_at,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Upload meal snap error:", err);
    const msg = err instanceof Error ? err.message : "Could not upload photo.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}