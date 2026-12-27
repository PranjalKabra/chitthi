import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { polishLetterDraft } from "@/lib/sarvam/llm";

const polishSchema = z.object({
  draft: z.string().trim().min(5, "Write or speak a line first.").max(3000),
  languageCode: z.string().default("en-IN"),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = polishSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid draft." },
        { status: 400 }
      );
    }

    const result = await polishLetterDraft(parsed.data);
    return NextResponse.json(result);
  } catch (err) {
    console.error("Sarvam 105B polish error:", err);
    const msg = err instanceof Error ? err.message : "Could not polish letter.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}