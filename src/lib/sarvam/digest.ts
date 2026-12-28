const SARVAM_CHAT_URL = "https://api.sarvam.ai/v2/chat/completions";

export interface GeneratedNewspaperCopy {
  headline: string;
  subheadline: string;
  storyParagraph1: string;
  storyParagraph2: string;
  lineOfTheWeek: string;
  lineAuthor: string;
  radioScript: string;
}

export async function generateSundayEdition(input: {
  familyName: string;
  cities: string[];
  letters: { senderName: string; subject: string | null; body: string }[];
  meals: { memberName: string; caption: string | null }[];
  moodLabel: string;
}): Promise<GeneratedNewspaperCopy> {
  const apiKey = process.env.SARVAM_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("Missing SARVAM_API_KEY in .env.local.");
  }

  const cityLine = input.cities.length > 0 ? input.cities.join(", ") : "Home";
  const letterContext =
    input.letters.length > 0
      ? input.letters
          .map(
            (l, i) =>
              `Letter ${i + 1} from ${l.senderName}${l.subject ? ` ("${l.subject}")` : ""}: ${l.body.slice(0, 450)}`
          )
          .join("\n")
      : "No letters were opened yet this week.";

  const mealContext =
    input.meals.length > 0
      ? input.meals
          .map((m) => `${m.memberName} shared: ${m.caption || "a meal photo"}`)
          .join("\n")
      : "No kitchen photos were shared yet this week.";

  const systemPrompt = [
    "You are the affectionate, slightly witty editor of a vintage Indian family newspaper called 'Sunday Chitthi'.",
    `Today's mood theme is: ${input.moodLabel}.`,
    "Return ONLY valid raw JSON (no markdown fences, no commentary) with these exact keys:",
    `{
      "headline": "Short punchy vintage newspaper headline (6-11 words)",
      "subheadline": "Warm playful deck line (10-16 words)",
      "storyParagraph1": "Warm front-page lead paragraph weaving in real details from the letters (2-3 sentences)",
      "storyParagraph2": "Playful second paragraph mentioning the kitchen/meal highlights and family spirit (2-3 sentences)",
      "lineOfTheWeek": "One sweet verbatim or lightly trimmed quote from the letters (under 18 words)",
      "lineAuthor": "First name of the member who wrote it",
      "radioScript": "A warm, joyful 45-60 second Sunday morning radio bulletin script (approx 85-115 words) addressed to the family, opening with 'Good morning, ...! Welcome to your Sunday Chitthi.'"
    }`,
    "Do NOT invent fake events or dates not supported by the notes. Keep the tone affectionate, charming, and family-friendly.",
  ].join(" ");

  const userPrompt = `Family: ${input.familyName}\nCities: ${cityLine}\n\nLetters this week:\n${letterContext}\n\nKitchen photos this week:\n${mealContext}`;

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
        { role: "user", content: userPrompt },
      ],
      temperature: 0.7,
      max_tokens: 900,
      stream: false,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      data?.error?.message || data?.message || `Digest generation failed (${res.status})`
    );
  }

  const raw = String(data?.choices?.[0]?.message?.content ?? "").trim();
  // Strip accidental ```json fences if returned
  const cleaned = raw
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  try {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    const parsed = JSON.parse(
      start >= 0 && end > start ? cleaned.slice(start, end + 1) : cleaned
    ) as Partial<GeneratedNewspaperCopy>;

    return {
      headline: parsed.headline || `${input.familyName} Checks In Across ${cityLine}`,
      subheadline:
        parsed.subheadline ||
        "Slow letters, warm meals, and small stories worth keeping on the fridge.",
      storyParagraph1:
        parsed.storyParagraph1 ||
        `Another quiet week passes inside the ${input.familyName} letterbox, where every note traveled calmly without the rush of missed calls.`,
      storyParagraph2:
        parsed.storyParagraph2 ||
        (input.meals.length > 0
          ? `The kitchen beat stayed busy with ${input.meals.length} fresh snapshot${input.meals.length > 1 ? "s" : ""} traded across the family table.`
          : "The kitchen board awaits next week’s first cup of chai and warm plate."),
      lineOfTheWeek:
        parsed.lineOfTheWeek ||
        input.letters[0]?.body.slice(0, 90) ||
        "Even a two-line note makes the distance feel shorter.",
      lineAuthor: parsed.lineAuthor || input.letters[0]?.senderName || input.familyName,
      radioScript:
        parsed.radioScript ||
        `Good morning, ${input.familyName}! Welcome to your Sunday Chitthi. This week your family stayed connected across ${cityLine} with ${input.letters.length} letters and ${input.meals.length} meal snapshots. Wishing everyone a calm Sunday and warm chai!`,
    };
  } catch {
    return {
      headline: `${input.familyName} Checks In Across ${cityLine}`,
      subheadline: "A quiet collection of letters, meals, and warmth from the past week.",
      storyParagraph1:
        cleaned.slice(0, 320) ||
        `This week, ${input.familyName} stayed close with ${input.letters.length} letters across ${cityLine}.`,
      storyParagraph2:
        input.meals.length > 0
          ? `Kitchen highlights featured ${input.meals.length} snapshots straight from your family tables.`
          : "Snap a meal photo next week to appear in the Kitchen Clipping corner.",
      lineOfTheWeek:
        input.letters[0]?.body.slice(0, 90) ||
        "Slow letters keep hearts in the same room.",
      lineAuthor: input.letters[0]?.senderName || input.familyName,
      radioScript: `Good morning, ${input.familyName}! Welcome to your Sunday Chitthi. This week your family exchanged ${input.letters.length} letters and ${input.meals.length} meal snaps across ${cityLine}. Wishing everyone a joyful Sunday!`,
    };
  }
}
