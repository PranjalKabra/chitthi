// TO BE USED FOR POLISHING LETTER

const SARVAM_CHAT_URL = "https://api.sarvam.ai/v2/chat/completions";

export async function polishLetterDraft(input: {
  draft: string;
  languageCode: string;
}): Promise<{ polished: string }> {
  const apiKey = process.env.SARVAM_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("Missing SARVAM_API_KEY in .env.local (restart npm run dev).");
  }

  const systemPrompt = [
    "You are helping a family member turn a rough typed or spoken note into a warm, natural personal letter.",
    `Keep the EXACT same language (${input.languageCode}) and personal tone — do NOT translate it.`,
    "Fix punctuation, remove verbal fillers (like um, uh, matlab), and break into short gentle paragraphs.",
    "Do NOT invent new facts, dates, or exaggerated poetry. Return ONLY the polished letter text.",
  ].join(" ");

  const res = await fetch(SARVAM_CHAT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "sarvam-105b-conversations",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: input.draft.trim().slice(0, 3000) },
      ],
    //   reasoning_effect: null, // to disable chain of thought
      temperature: 0.5,
      max_tokens: 1500,
      stream: false,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg =
      data?.error?.message || data?.message || `Sarvam 105B failed (${res.status})`;
    throw new Error(errMsg);
  }

  const polished = String(data?.choices?.[0]?.message?.content ?? "").trim();
  console.log("105B raw:", JSON.stringify(data.choices?.[0]));
  if (!polished) throw new Error("Sarvam 105B returned empty text.");

  return { polished };
}