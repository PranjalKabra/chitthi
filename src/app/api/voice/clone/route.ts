import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { createSavedVoice } from "@/lib/sarvam/voiceClone";
import { findMemberById, saveMemberVoiceClone } from "@/lib/db/familyRepo";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  try {
    const form = await req.formData();
    const consent = form.get("consent") === "true";
    const file = form.get("file");
    const languageCode = String(form.get("languageCode") ?? "en-IN");

    if (!consent) {
      return NextResponse.json(
        { error: "Please check the consent box to save your voice." },
        { status: 400 }
      );
    }
    if (!(file instanceof Blob) || file.size === 0) {
      return NextResponse.json(
        { error: "Record a 10–15 second voice sample first." },
        { status: 400 }
      );
    }

    const me = await findMemberById(session.familyId, session.memberId);
    if (!me) {
      return NextResponse.json({ error: "Member not found." }, { status: 404 });
    }

    const { voiceId } = await createSavedVoice({
      audioBlob: file,
      filename: "voice-sample.webm",
      name: `${me.name}-${me.id.slice(0, 6)}`,
      languageCode,
    });

    await saveMemberVoiceClone({
      familyId: session.familyId,
      memberId: session.memberId,
      sarvamVoiceId: voiceId,
    });

    return NextResponse.json({ ok: true, voiceCloneConsent: true });
  } catch (err) {
    console.error("Voice clone setup error:", err);
    const msg = err instanceof Error ? err.message : "Could not save voice.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}