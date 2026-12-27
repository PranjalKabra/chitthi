import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { transcribeAudio } from "@/lib/sarvam/saaras";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  try {
    const incoming = await req.formData();
    const file = incoming.get("file");
    const languageCode = String(incoming.get("languageCode") ?? "unknown");

    if (!(file instanceof Blob) || file.size === 0) {
      return NextResponse.json({ error: "No audio received." }, { status: 400 });
    }
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: "Audio clip too large (max 10 MB)." }, { status: 400 });
    }

    const result = await transcribeAudio({
      audioBlob: file,
      filename: "letter-voice.webm",
      languageCode,
      mode: "transcribe",
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("Saaras transcribe error:", err);
    const msg = err instanceof Error ? err.message : "Could not transcribe audio.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}