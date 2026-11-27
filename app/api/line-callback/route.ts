import { NextRequest, NextResponse } from "next/server";
import { upsertLineUser } from "@/lib/users";
import { setSessionCookie } from "@/lib/session-auth";
import { BASE_PATH } from "@/lib/api";

/** LINE Login callback: exchange the code, load the profile, start a session. */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const fail = NextResponse.redirect(new URL(`${BASE_PATH}/login?error=line`, url.origin));
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const expected = request.cookies.get("line_oauth_state")?.value;
  const channelId = process.env.NEXT_PUBLIC_LINE_CHANNEL_ID;
  const channelSecret = process.env.LINE_CHANNEL_SECRET;
  if (!code || !state || state !== expected || !channelId || !channelSecret) return fail;

  const tokenRes = await fetch("https://api.line.me/oauth2/v2.1/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: `${url.origin}${BASE_PATH}/api/line-callback`, client_id: channelId, client_secret: channelSecret }),
  });
  if (!tokenRes.ok) return fail;
  const token = (await tokenRes.json()) as { access_token?: string };
  if (!token.access_token) return fail;

  const profileRes = await fetch("https://api.line.me/v2/profile", { headers: { Authorization: `Bearer ${token.access_token}` } });
  if (!profileRes.ok) return fail;
  const profile = (await profileRes.json()) as { userId: string; displayName?: string; pictureUrl?: string };

  const rawNext = request.cookies.get("line_oauth_next")?.value || "/dashboard";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/dashboard";

  const user = upsertLineUser({ lineUserId: profile.userId, displayName: profile.displayName ?? null, pictureUrl: profile.pictureUrl ?? null });
  const response = NextResponse.redirect(new URL(`${BASE_PATH}${next}`, url.origin));
  setSessionCookie(response, user.id);
  response.cookies.set("line_oauth_state", "", { path: "/", maxAge: 0 });
  response.cookies.set("line_oauth_next", "", { path: "/", maxAge: 0 });
  return response;
}
