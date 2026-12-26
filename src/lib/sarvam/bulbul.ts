const SARVAM_TTS_URL = "https://api.sarvam.ai/text-to-speech";

export interface SynthesizeSpeechInput {
  text: string;
  targetLanguageCode?: string;
  speaker?: string;
  pace?: number;
}

export async function synthesizeSpeech(
  input: SynthesizeSpeechInput
): Promise<{ audioBase64: string; requestId: string }> {
  const apiKey = process.env.SARVAM_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("Missing SARVAM_API_KEY in .env.local (restart npm run dev after adding it).");
  }

  // Bulbul REST accepts up to 2,500 chars per call
  const trimmedText = input.text.trim().slice(0, 2400);
  if (!trimmedText) {
    throw new Error("No letter text to read aloud.");
  }

  const res = await fetch(SARVAM_TTS_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-subscription-key": apiKey,
    },
    body: JSON.stringify({
      text: trimmedText,
      target_language_code: input.targetLanguageCode || "en-IN",
      model: "bulbul:v3",
      speaker: input.speaker || "priya",
      pace: input.pace ?? 0.95,
      speech_sample_rate: 24000,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg =
      data?.error?.message || data?.message || `Sarvam TTS failed (${res.status})`;
    throw new Error(errMsg);
  }

  const audioBase64 = data?.audios?.[0];
  if (!audioBase64) {
    throw new Error("Sarvam TTS returned no audio.");
  }

  return {
    audioBase64,
    requestId: data.request_id ?? "",
  };
}
