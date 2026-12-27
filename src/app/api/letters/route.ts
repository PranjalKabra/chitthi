import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { createLetterSchema } from "@/core/validators/letters";
import { resolveDeliverAt } from "@/core/rules/delivery";
import {
  createLetterWithRecipients,
  listInboxForMember,
  listSentByMember,
} from "@/lib/db/letterRepo";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  try {
    const [inbox, sent] = await Promise.all([
      listInboxForMember(session.familyId, session.memberId),
      listSentByMember(session.familyId, session.memberId),
    ]);
    return NextResponse.json({ inbox, sent });
  } catch (err) {
    console.error("Load letters error:", err);
    return NextResponse.json(
      { error: "Could not load letters." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = createLetterSchema.safeParse(body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return NextResponse.json(
        { error: issue?.message ?? "Invalid letter details." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const deliverAt = resolveDeliverAt({
      deliveryType: input.deliveryType,
      scheduledAt: input.scheduledAt,
    });

    if (
      (input.deliveryType === "evening_post" ||
        input.deliveryType === "milestone") &&
      new Date(deliverAt).getTime() <= Date.now()
    ) {
      return NextResponse.json(
        { error: "Please pick a future date and time (IST)." },
        { status: 400 }
      );
    }

    const letter = await createLetterWithRecipients({
      familyId: session.familyId,
      senderId: session.memberId,
      subject: input.subject,
      body: input.body,
      originalLang: input.originalLang,
      sticker: input.sticker,
      deliveryType: input.deliveryType,
      deliverAt,
      milestoneLabel: input.milestoneLabel,
      recipientIds: input.recipientIds,
    });

    return NextResponse.json({ letter }, { status: 201 });
  } catch (err) {
    console.error("Send letter error:", err);
    const detail = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      {
        error:
          process.env.NODE_ENV !== "production"
            ? `Send failed: ${detail}`
            : "Could not send letter right now.",
      },
      { status: 500 }
    );
  }
}