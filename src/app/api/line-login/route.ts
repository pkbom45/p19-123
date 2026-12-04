import { NextResponse } from "next/server";
import { BASE_PATH } from "@/lib/api";

/** Start the LINE Login (OAuth) flow. `?next=` controls where to return after success. */
export async function GET(request: Request) {
  const channelId = process.env.NEXT_PUBLIC_LINE_CHANNEL_ID;
  if (!channelId) return NextResponse.json({ error: "LINE not configured" }, { status: 500 });
  const url = new URL(request.url);
  const origin = url.origin;
  const rawNext = url.searchParams.get("next") || "/dashboard";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/dashboard";
  const state = crypto.randomUUID();
  const authorize = new URL("https://access.line.me/oauth2/v2.1/authorize");
  authorize.searchParams.set("response_type", "code");
  authorize.searchParams.set("client_id", channelId);
  authorize.searchParams.set("redirect_uri", `${origin}${BASE_PATH}/api/line-callback`);
  authorize.searchParams.set("state", state);
  authorize.searchParams.set("scope", "profile openid");
  const response = NextResponse.redirect(authorize.toString());
  const cookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "0", sameSite: "lax" as const, path: "/", maxAge: 600 };
  response.cookies.set("line_oauth_state", state, cookieOptions);
  response.cookies.set("line_oauth_next", next, cookieOptions);
  return response;
}
