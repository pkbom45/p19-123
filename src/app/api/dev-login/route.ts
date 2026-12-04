import { NextRequest, NextResponse } from "next/server";
import { updateUser, upsertGoogleUser } from "@/lib/users";
import { setSessionCookie } from "@/lib/session-auth";

/** Dev-only sign-in (no OAuth). Disabled in production unless ALLOW_DEV_LOGIN=1 (เครื่อง test เท่านั้น). */
export async function POST(request: NextRequest) {
  const devLoginEnabled =
    process.env.NODE_ENV !== "production" || process.env.ALLOW_DEV_LOGIN === "1";
  if (!devLoginEnabled) {
    return NextResponse.json({ error: "not available" }, { status: 403 });
  }
  const body = (await request.json().catch(() => ({}))) as { email?: string; name?: string; level?: string };
  const email = body.email || "dev@local";
  let user = upsertGoogleUser({ googleId: `dev-${email}`, name: body.name || "Dev Admin", email });
  if (body.level) user = updateUser(user.id, { level: body.level }) ?? user;
  const response = NextResponse.json({ ok: true, userId: user.id });
  setSessionCookie(response, user.id);
  return response;
}
