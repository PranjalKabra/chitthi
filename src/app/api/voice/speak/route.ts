import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { synthesizeSpeech } from "@/lib/sarvam/bulbul";
import { synthesizeWithClonedVoice } from "@/lib/sarvam/voiceClone";
import { getMemberVoiceId } from "@/lib/db/familyRepo";

const speakSchema = z.object({
  text: z.string().trim().min(1, "No text to read aloud").max(2500),
  targetLanguageCode: z.string().default("en-IN"),
  senderId: z.string().uuid().optional(),
  speaker: z.string().optional(),
  pace: z.number().min(0.5).max(2.0).optional(),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = speakSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid request." },
        { status: 400 }
      );
    }

    // 1. If the letter's sender opted into voice cloning, use THEIR real voice!
    if (parsed.data.senderId) {
      const voiceId = await getMemberVoiceId(session.familyId, parsed.data.senderId);
      if (voiceId) {
        try {
          const cloned = await synthesizeWithClonedVoice({
            voiceId,
            text: parsed.data.text,
            languageCode: parsed.data.targetLanguageCode,
          });
          return NextResponse.json({
            audioBase64: cloned.audioBase64,
            mimeType: "audio/wav",
            voiceSource: "sender-clone",
          });
        } catch (cloneErr) {
          console.warn("Clone failed, falling back to Bulbul:", cloneErr);
        }
      }
    }

    // 2. Graceful fallback: Bulbul v3 warm narrator voice
    const result = await synthesizeSpeech(parsed.data);
    return NextResponse.json({
      audioBase64: result.audioBase64,
      mimeType: "audio/wav",
      voiceSource: "bulbul",
      requestId: result.requestId,
    });
  } catch (err) {
    console.error("Speak route error:", err);
    const msg = err instanceof Error ? err.message : "Could not generate audio.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}