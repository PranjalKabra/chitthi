import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { translateText } from "@/lib/sarvam/mayura";

const translateSchema = z.object({
  text: z.string().trim().min(1, "No letter text to translate.").max(2500),
  sourceLanguageCode: z.string().default("auto"),
  targetLanguageCode: z.string().min(2),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = translateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid translation request." },
        { status: 400 }
      );
    }

    const result = await translateText(parsed.data);
    return NextResponse.json(result);
  } catch (err) {
    console.error("Mayura translate error:", err);
    const msg = err instanceof Error ? err.message : "Could not translate letter.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}