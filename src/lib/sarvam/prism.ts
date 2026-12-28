const SARVAM_PRISM_URL = "https://api.sarvam.ai/v2/systemone";

export type EditionMoodKey =
  | "warm_cozy"
  | "celebratory"
  | "playful"
  | "missing_home"
  | "everyday_calm";

export interface EditionMoodResult {
  key: EditionMoodKey;
  label: string;
  confidencePct: number;
  isPrivateWarning: boolean;
  source: "sarvam-prism" | "fallback";
}

const MOOD_LABELS: Record<EditionMoodKey, string> = {
  warm_cozy: "Warm & Cozy Edition",
  celebratory: "Celebratory Edition",
  playful: "Playful & Light Edition",
  missing_home: "Missing Home Edition",
  everyday_calm: "Quiet Sunday Edition",
};

export async function analyzeWeekWithPrism(
  summaryState: string
): Promise<EditionMoodResult> {
  const apiKey = process.env.SARVAM_API_KEY?.trim();
  if (!apiKey || summaryState.trim().length < 5) {
    return {
      key: "warm_cozy",
      label: MOOD_LABELS.warm_cozy,
      confidencePct: 100,
      isPrivateWarning: false,
      source: "fallback",
    };
  }

  try {
    const res = await fetch(SARVAM_PRISM_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "api-subscription-key": apiKey,
      },
      body: JSON.stringify({
        model: "sarvam-prism",
        state: summaryState.slice(0, 6000),
        questions: {
          edition_mood: {
            type: "choice",
            instructions:
              "Pick the single best newspaper edition mood for this family's weekly letters and meals.",
            criteria: {
              warm_cozy: "Affectionate everyday family warmth, tea, food, checking in",
              celebratory: "Birthdays, exams finished, milestones, proud news, festivals",
              playful: "Jokes, teasing, funny stories, sibling banter",
              missing_home: "Longing for home, missing family meals or hugs, nostalgia",
              everyday_calm: "Brief quiet check-ins or mostly empty week",
            },
          },
          contains_sensitive: {
            type: "noul",
            instructions:
              "Does this text contain sensitive medical, financial, or private conflict details that shouldn't be printed publicly on a family fridge?",
          },
        },
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error?.message || `Prism failed (${res.status})`);
    }

    const moodAnswer = data?.answers?.edition_mood;
    const rawKey = String(moodAnswer?.choice ?? "warm_cozy") as EditionMoodKey;
    const key: EditionMoodKey = rawKey in MOOD_LABELS ? rawKey : "warm_cozy";
    const prob = Number(moodAnswer?.probabilities?.[key] ?? 0.78);
    const sensitiveProb = Number(data?.answers?.contains_sensitive?.noul ?? 0);

    return {
      key,
      label: MOOD_LABELS[key],
      confidencePct: Math.round(Math.min(1, Math.max(0, prob)) * 100),
      isPrivateWarning: sensitiveProb >= 0.7,
      source: "sarvam-prism",
    };
  } catch (err) {
    console.warn("Sarvam Prism unavailable, using calm fallback:", err);
    return {
      key: "warm_cozy",
      label: MOOD_LABELS.warm_cozy,
      confidencePct: 85,
      isPrivateWarning: false,
      source: "fallback",
    };
  }
}
