import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { translateLongForm } from "@/lib/sarvam/sarvamTranslate";

const translateDigestSchema = z.object({
  targetLanguageCode: z.string().min(2),
  copy: z.object({
    headline: z.string(),
    subheadline: z.string(),
    storyParagraph1: z.string(),
    storyParagraph2: z.string(),
    lineOfTheWeek: z.string(),
    lineAuthor: z.string(),
    radioScript: z.string(),
  }),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = translateDigestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid translate request." }, { status: 400 });
    }

    const { copy, targetLanguageCode } = parsed.data;
    if (targetLanguageCode === "en-IN") {
      return NextResponse.json({ copy });
    }

    // Batch into 2 parallel sarvam-translate:v1 calls (faster & under 2,000 char cap)
    const [
      headline,
      subheadline,
      storyParagraph1,
      storyParagraph2,
      lineOfTheWeek,
      radioScript,
    ] = await Promise.all([
      translateLongForm({ text: copy.headline, targetLanguageCode }),
      translateLongForm({ text: copy.subheadline, targetLanguageCode }),
      translateLongForm({ text: copy.storyParagraph1, targetLanguageCode }),
      translateLongForm({ text: copy.storyParagraph2, targetLanguageCode }),
      translateLongForm({ text: copy.lineOfTheWeek, targetLanguageCode }),
      translateLongForm({ text: copy.radioScript, targetLanguageCode }),
    ]);

    return NextResponse.json({
      copy: {
        headline,
        subheadline,
        storyParagraph1,
        storyParagraph2,
        lineOfTheWeek,
        lineAuthor: copy.lineAuthor,
        radioScript,
      },
    });
  } catch (err) {
    console.error("Digest translate error:", err);
    const msg = err instanceof Error ? err.message : "Could not translate edition.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
