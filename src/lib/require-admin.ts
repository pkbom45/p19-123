import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getUser } from "./users";
import { CUSTOMER_SESSION_COOKIE, readSessionToken } from "./session-auth";
import { canUseAdminApi, resolveProfileLevel, type ProfileLevel } from "./permissions";

export interface SessionLevel {
  userId: string;
  level: ProfileLevel;
  name: string | null;
  email: string | null;
}

function tokenFromCookieHeader(header: string | null): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    const name = part.slice(0, eq).trim();
    if (name !== CUSTOMER_SESSION_COOKIE) continue;
    return decodeURIComponent(part.slice(eq + 1).trim());
  }
  return undefined;
}

export async function loadSessionLevel(token: string | undefined): Promise<SessionLevel | null> {
  const session = readSessionToken(token);
  if (!session) return null;
  const user = getUser(session.subject);
  if (!user) return null;
  return { userId: user.id, level: resolveProfileLevel(user), name: user.name, email: user.email };
}

/** For server components — read the current request's cookie. */
export async function getSessionLevelFromCookies(): Promise<SessionLevel | null> {
  const store = await cookies();
  return loadSessionLevel(store.get(CUSTOMER_SESSION_COOKIE)?.value);
}

/** For API routes. */
export async function getSessionLevelFromRequest(request: Request): Promise<SessionLevel | null> {
  return loadSessionLevel(tokenFromCookieHeader(request.headers.get("cookie")));
}

export async function requireAdminApi(
  request: Request
): Promise<{ session: SessionLevel } | { response: NextResponse }> {
  const session = await getSessionLevelFromRequest(request);
  if (!session) return { response: NextResponse.json({ error: "ต้องเข้าสู่ระบบก่อน" }, { status: 401 }) };
  if (!canUseAdminApi(session.level)) {
    return { response: NextResponse.json({ error: "ไม่มีสิทธิ์ใช้งานส่วนแอดมิน (ต้องเป็นระดับ Admin ขึ้นไป)" }, { status: 403 }) };
  }
  return { session };
}
