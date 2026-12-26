import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  findFamilyByInviteToken,
  findFamilyByKeyword,
  listFamilyMembers,
} from "@/lib/db/familyRepo";
import {
  createFamilyTicket,
  FAMILY_TICKET_COOKIE_NAME,
} from "@/lib/auth/session";

const verifySchema = z.union([
  z.object({
    inviteToken: z.string().min(6),
  }),
  z.object({
    keyword: z.string().trim().toLowerCase().min(1, "Enter family keyword"),
    password: z.string().min(1, "Enter family password"),
  }),
]);

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter valid family details." },
        { status: 400 }
      );
    }

    let family = null;

    if ("inviteToken" in parsed.data) {
      family = await findFamilyByInviteToken(parsed.data.inviteToken);
      if (!family) {
        return NextResponse.json(
          { error: "This invite QR link is invalid or expired." },
          { status: 404 }
        );
      }
    } else {
      const found = await findFamilyByKeyword(parsed.data.keyword);
      if (!found) {
        return NextResponse.json(
          { error: "No family found with that keyword." },
          { status: 404 }
        );
      }
      const ok = await bcrypt.compare(parsed.data.password, found.passwordHash);
      if (!ok) {
        return NextResponse.json(
          { error: "Wrong family password." },
          { status: 401 }
        );
      }
      family = found.family;
    }

    const members = await listFamilyMembers(family.id);
    const ticket = createFamilyTicket(family.id);

    const res = NextResponse.json({
      family: { id: family.id, displayName: family.displayName, keyword: family.keyword },
      members,
    });
    res.cookies.set(FAMILY_TICKET_COOKIE_NAME, ticket, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 15,
    });
    return res;
  } catch (err) {
    console.error("Verify family error:", err);
    return NextResponse.json(
      { error: "Could not verify family right now." },
      { status: 500 }
    );
  }
}
