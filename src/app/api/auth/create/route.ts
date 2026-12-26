import crypto from "crypto";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { createFamilySchema } from "@/core/validators/auth";
import {
  createFamily,
  createMember,
  findFamilyByKeyword,
} from "@/lib/db/familyRepo";
import {
  createSessionToken,
  SESSION_COOKIE_NAME,
} from "@/lib/auth/session";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = createFamilySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const existing = await findFamilyByKeyword(input.keyword);
    if (existing) {
      return NextResponse.json(
        { error: "That family keyword is already taken. Try another!" },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const inviteToken = crypto.randomBytes(12).toString("base64url");

    const family = await createFamily({
      keyword: input.keyword,
      displayName: input.displayName,
      passwordHash,
      inviteToken,
    });

    const member = await createMember({
      familyId: family.id,
      name: input.memberName,
      role: input.role,
      city: input.city,
      preferredLang: input.preferredLang,
    });

    const token = createSessionToken({
      familyId: family.id,
      memberId: member.id,
      role: member.role,
    });

    const res = NextResponse.json({ family, member }, { status: 201 });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch (err) {
    console.error("Create family error:", err);
    const detail =
      err instanceof Error
        ? err.message
        : typeof err === "object" && err && "message" in err
        ? String((err as { message: unknown }).message)
        : "Unknown server error";
    return NextResponse.json(
      {
        error:
          process.env.NODE_ENV !== "production"
            ? `Create failed: ${detail}`
            : "Could not create family right now.",
      },
      { status: 500 }
    );
  }
}