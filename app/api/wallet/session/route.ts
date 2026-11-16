import { NextRequest, NextResponse } from "next/server";
import { getUser, levelOf } from "@/lib/users";
import { getCustomerSession } from "@/lib/session-auth";

/** Who am I? Returns the signed-in user + profile level (or { authenticated: false }). */
export async function GET(request: NextRequest) {
  const session = getCustomerSession(request);
  const user = session ? getUser(session.subject) : undefined;
  if (!user) return NextResponse.json({ authenticated: false });
  return NextResponse.json({
    authenticated: true,
    userId: user.id,
    name: user.google_name ?? user.line_display_name ?? user.name,
    email: user.email,
    walletBalance: user.wallet_balance,
    level: levelOf(user),
  });
}
