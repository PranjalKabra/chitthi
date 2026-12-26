import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { listFamilyMembers, updateMemberPresence } from "@/lib/db/familyRepo";
import { findGoodCallWindows } from "@/core/rules/callWindow";

const updatePresenceSchema = z.object({
  mode: z.enum(["free", "study", "working", "aarti"]),
  minutes: z.number().int().min(5).max(720).nullable().optional(),
});

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const members = await listFamilyMembers(session.familyId);
  const me = members.find((m) => m.id === session.memberId);
  const callWindows = me ? findGoodCallWindows(me, members) : [];

  return NextResponse.json({ me, members, callWindows });
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = updatePresenceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid presence mode" }, { status: 400 });
  }

  const until = parsed.data.minutes
    ? new Date(Date.now() + parsed.data.minutes * 60_000).toISOString()
    : null;

  const updated = await updateMemberPresence({
    memberId: session.memberId,
    familyId: session.familyId,
    mode: parsed.data.mode,
    until,
  });

  return NextResponse.json({ member: updated });
}