import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { joinFamilySchema } from "@/core/validators/auth";
import { createMember, findFamilyByKeyword } from "@/lib/db/familyRepo";
import {
  createSessionToken,
  SESSION_COOKIE_NAME,
} from "@/lib/auth/session";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = joinFamilySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const found = await findFamilyByKeyword(input.keyword);
    if (!found) {
      return NextResponse.json(
        { error: "No family found with that keyword." },
        { status: 404 }
      );
    }

    const ok = await bcrypt.compare(input.password, found.passwordHash);
    if (!ok) {
      return NextResponse.json(
        { error: "Wrong family password." },
        { status: 401 }
      );
    }

    const member = await createMember({
      familyId: found.family.id,
      name: input.memberName,
      role: input.role,
      city: input.city,
      preferredLang: input.preferredLang,
    });

    const token = createSessionToken({
      familyId: found.family.id,
      memberId: member.id,
      role: member.role,
    });

    const res = NextResponse.json({ family: found.family, member });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch (err) {
    console.error("Join family error:", err);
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
            ? `Join failed: ${detail}`
            : "Could not join family right now.",
      },
      { status: 500 }
    );
  }
}