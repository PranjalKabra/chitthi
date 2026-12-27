// FOR TRANSCRIBING AUDIO TO TEXT

const SARVAM_STT_URL = "https://api.sarvam.ai/speech-to-text";

export interface TranscribeAudioInput {
  audioBlob: Blob;
  filename: string;
  languageCode?: string; // "hi-IN", "en-IN", or "unknown" (auto-detect)
  mode?: "transcribe" | "translate" | "verbatim" | "translit" | "codemix";
}

export async function transcribeAudio(
  input: TranscribeAudioInput
): Promise<{ transcript: string; languageCode: string; requestId: string }> {
  const apiKey = process.env.SARVAM_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("Missing SARVAM_API_KEY in .env.local (restart npm run dev).");
  }

  const form = new FormData();
  form.append("file", input.audioBlob, input.filename);
  form.append("model", "saaras:v4");
  form.append("mode", input.mode ?? "transcribe");
  if (input.languageCode) {
    form.append("language_code", input.languageCode);
  }

  const res = await fetch(SARVAM_STT_URL, {
    method: "POST",
    headers: {
      // Do NOT set Content-Type manually — FormData sets the boundary automatically!
      "api-subscription-key": apiKey,
    },
    body: form,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg =
      data?.error?.message || data?.message || `Saaras STT failed (${res.status})`;
    throw new Error(errMsg);
  }

  return {
    transcript: String(data?.transcript ?? "").trim(),
    languageCode: String(data?.language_code ?? input.languageCode ?? "en-IN"),
    requestId: String(data?.request_id ?? ""),
  };
}