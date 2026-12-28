const SARVAM_TRANSLATE_URL = "https://api.sarvam.ai/translate";

export async function translateLongForm(input: {
  text: string;
  sourceLanguageCode?: string;
  targetLanguageCode: string;
}): Promise<string> {
  const apiKey = process.env.SARVAM_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("Missing SARVAM_API_KEY in .env.local.");
  }

  // sarvam-translate:v1 handles up to 2,000 characters per call
  const cleanText = input.text.trim().slice(0, 1950);
  if (!cleanText) return "";

  const res = await fetch(SARVAM_TRANSLATE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-subscription-key": apiKey,
    },
    body: JSON.stringify({
      input: cleanText,
      source_language_code: input.sourceLanguageCode || "en-IN",
      target_language_code: input.targetLanguageCode,
      model: "sarvam-translate:v1",
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      data?.error?.message ||
        data?.message ||
        `Sarvam Translate failed (${res.status})`
    );
  }

  return String(data?.translated_text ?? cleanText).trim();
}
