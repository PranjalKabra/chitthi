import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { markLetterOpened } from "@/lib/db/letterRepo";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  try {
    const { id } = await context.params;

    const result = await markLetterOpened({
      familyId: session.familyId,
      letterId: id,
      recipientId: session.memberId,
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("Open letter error:", err);
    const msg = err instanceof Error ? err.message : "Could not open letter.";
    const status = msg.includes("still sealed") ? 403 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}