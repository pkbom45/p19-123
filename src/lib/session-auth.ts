import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";

export const CUSTOMER_SESSION_COOKIE = "p19_customer_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 14;

export interface SessionPayload {
  role: "customer";
  subject: string;
  expiresAt: number;
}

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET must be configured with at least 32 characters");
  }
  return secret;
}

function signature(value: string): string {
  return createHmac("sha256", getAuthSecret()).update(value).digest("base64url");
}

export function createSessionToken(subject: string): string {
  const payload: SessionPayload = {
    role: "customer",
    subject,
    expiresAt: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${encoded}.${signature(encoded)}`;
}

export function readSessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const [encoded, suppliedSignature, extra] = token.split(".");
  if (!encoded || !suppliedSignature || extra !== undefined) return null;

  let expectedSignature: string;
  try {
    expectedSignature = signature(encoded);
  } catch (error) {
    console.error("Session authentication is not configured", error);
    return null;
  }

  const supplied = Buffer.from(suppliedSignature);
  const expected = Buffer.from(expectedSignature);
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;

  try {
    const payload: unknown = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (
      typeof payload !== "object" || payload === null ||
      !("role" in payload) || !("subject" in payload) || !("expiresAt" in payload) ||
      (payload as SessionPayload).role !== "customer" ||
      typeof (payload as SessionPayload).subject !== "string" ||
      typeof (payload as SessionPayload).expiresAt !== "number" ||
      (payload as SessionPayload).expiresAt <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return payload as SessionPayload;
  } catch {
    return null;
  }
}

/** secure cookie = production + ไม่ได้ปิดผ่าน COOKIE_SECURE=0 (เครื่อง test ที่ http:// ใช้) */
function cookieSecure(): boolean {
  return process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "0";
}

export function setSessionCookie(response: NextResponse, subject: string): void {
  response.cookies.set(CUSTOMER_SESSION_COOKIE, createSessionToken(subject), {
    httpOnly: true,
    secure: cookieSecure(),
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(CUSTOMER_SESSION_COOKIE, "", {
    httpOnly: true,
    secure: cookieSecure(),
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
}

export function getCustomerSession(request: NextRequest): SessionPayload | null {
  return readSessionToken(request.cookies.get(CUSTOMER_SESSION_COOKIE)?.value);
}
