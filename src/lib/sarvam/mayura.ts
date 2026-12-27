// FOR TRANSLATION

const SARVAM_TRANSLATE_URL = "https://api.sarvam.ai/translate";

export interface TranslateTextInput {
  text: string;
  sourceLanguageCode: string; // e.g. "en-IN" or "auto"
  targetLanguageCode: string; // e.g. "hi-IN", "ta-IN"
  mode?: "formal" | "modern-colloquial" | "classic-colloquial" | "code-mixed";
}

export async function translateText(
  input: TranslateTextInput
): Promise<{ translatedText: string }> {
  const apiKey = process.env.SARVAM_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("Missing SARVAM_API_KEY in .env.local (restart npm run dev).");
  }

  const cleanText = input.text.trim().slice(0, 950);
  if (!cleanText) throw new Error("No text to translate.");

  const res = await fetch(SARVAM_TRANSLATE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-subscription-key": apiKey,
    },
    body: JSON.stringify({
      input: cleanText,
      source_language_code: input.sourceLanguageCode || "auto",
      target_language_code: input.targetLanguageCode,
      model: "mayura:v1",
      mode: input.mode ?? "modern-colloquial",
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg =
      data?.error?.message || data?.message || `Mayura failed (${res.status})`;
    throw new Error(errMsg);
  }

  const translatedText = String(data?.translated_text ?? "").trim();
  if (!translatedText) throw new Error("Mayura returned empty translation.");

  return { translatedText };
}