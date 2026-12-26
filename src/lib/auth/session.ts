import crypto from "crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "chitthi_session";
export const FAMILY_TICKET_COOKIE_NAME = "chitthi_family_ticket";

export interface SessionPayload {
  familyId: string;
  memberId: string;
  role: "member" | "elder";
  exp: number; // Unix timestamp in seconds
}

export interface FamilyTicketPayload {
  familyId: string;
  purpose: "family_ticket";
  exp: number;
}

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("Missing SESSION_SECRET env var");
  return secret;
}

function sign(data: string): string {
  return crypto
    .createHmac("sha256", getSecret())
    .update(data)
    .digest("base64url");
}

export function createSessionToken(
  payload: Omit<SessionPayload, "exp">,
  daysValid = 30
): string {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + daysValid * 86400,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString("base64url");
  return `${encoded}.${sign(encoded)}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encoded, signature] = parts;
  const expected = sign(encoded);
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SessionPayload;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export function createFamilyTicket(familyId: string, minutesValid = 15): string {
  const fullPayload: FamilyTicketPayload = {
    familyId,
    purpose: "family_ticket",
    exp: Math.floor(Date.now() / 1000) + minutesValid * 60,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString("base64url");
  return `${encoded}.${sign(encoded)}`;
}

export function verifyFamilyTicket(token: string): FamilyTicketPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encoded, signature] = parts;
  const expected = sign(encoded);
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as FamilyTicketPayload;
    if (payload.purpose !== "family_ticket") return null;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function getFamilyTicket(): Promise<FamilyTicketPayload | null> {
  const store = await cookies();
  const token = store.get(FAMILY_TICKET_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyFamilyTicket(token);
}