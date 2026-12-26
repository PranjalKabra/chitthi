import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { synthesizeSpeech } from "@/lib/sarvam/bulbul";

const speakSchema = z.object({
  text: z.string().trim().min(1, "No text to read aloud").max(2500),
  targetLanguageCode: z.string().default("en-IN"),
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

    const result = await synthesizeSpeech(parsed.data);
    return NextResponse.json({
      audioBase64: result.audioBase64,
      mimeType: "audio/wav",
      requestId: result.requestId,
    });
  } catch (err) {
    console.error("Sarvam Bulbul error:", err);
    const msg = err instanceof Error ? err.message : "Could not generate audio.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
