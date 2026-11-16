import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/session-auth";

/** Clear the customer session cookie (used by the member logout button). */
export async function POST() {
  const response = NextResponse.json({ ok: true });
  clearSessionCookie(response);
  return response;
}
