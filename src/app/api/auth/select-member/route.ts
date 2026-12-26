import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createMember,
  findFamilyById,
  findMemberById,
} from "@/lib/db/familyRepo";
import {
  createSessionToken,
  FAMILY_TICKET_COOKIE_NAME,
  getFamilyTicket,
  SESSION_COOKIE_NAME,
} from "@/lib/auth/session";

const selectSchema = z.object({
  existingMemberId: z.string().uuid().optional(),
  newMember: z
    .object({
      name: z.string().trim().min(1, "Enter your name").max(40),
      city: z.string().trim().max(40).optional(),
      role: z.enum(["member", "elder"]).default("member"),
      preferredLang: z.string().default("en-IN"),
    })
    .optional(),
});

export async function POST(req: Request) {
  try {
    const ticket = await getFamilyTicket();
    if (!ticket) {
      return NextResponse.json(
        { error: "Session expired. Please verify your family again." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const parsed = selectSchema.safeParse(body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return NextResponse.json(
        {
          error: issue
            ? `${issue.path.join(".") || "input"}: ${issue.message}`
            : "Invalid input",
        },
        { status: 400 }
      );
    }

    const { existingMemberId, newMember } = parsed.data;
    if (!existingMemberId && !newMember) {
      return NextResponse.json(
        { error: "Pick your name or add yourself as a new member." },
        { status: 400 }
      );
    }

    const family = await findFamilyById(ticket.familyId);
    if (!family) {
      return NextResponse.json(
        { error: "Family no longer exists." },
        { status: 404 }
      );
    }

    let member = null;
    if (existingMemberId) {
      member = await findMemberById(family.id, existingMemberId);
      if (!member) {
        return NextResponse.json(
          { error: "Member not found in this family." },
          { status: 404 }
        );
      }
    } else if (newMember) {
      member = await createMember({
        familyId: family.id,
        name: newMember.name,
        role: newMember.role,
        city: newMember.city,
        preferredLang: newMember.preferredLang,
      });
    }

    if (!member) {
      return NextResponse.json({ error: "No member selected." }, { status: 400 });
    }

    const token = createSessionToken({
      familyId: family.id,
      memberId: member.id,
      role: member.role,
    });

    const res = NextResponse.json({ family, member });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    // Clear the temporary 15-min family ticket once logged in
    res.cookies.set(FAMILY_TICKET_COOKIE_NAME, "", { path: "/", maxAge: 0 });
    return res;
  } catch (err) {
    console.error("Select member error:", err);
    return NextResponse.json(
      { error: "Could not enter family box right now." },
      { status: 500 }
    );
  }
}
