import { NextRequest, NextResponse } from "next/server";
import { upsertLineUser } from "@/lib/users";
import { setSessionCookie } from "@/lib/session-auth";

/** LINE login: client sends the LINE profile; we create/update the user and start a session. */
export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { lineUserId?: string; lineDisplayName?: string; linePictureUrl?: string };
    if (!body.lineUserId) return NextResponse.json({ error: "LINE User ID is required" }, { status: 400 });
    const user = upsertLineUser({ lineUserId: body.lineUserId, displayName: body.lineDisplayName ?? null, pictureUrl: body.linePictureUrl ?? null });
    const response = NextResponse.json({ id: user.id, name: user.line_display_name ?? user.name, walletBalance: user.wallet_balance });
    setSessionCookie(response, user.id);
    return response;
  } catch (error) {
    console.error("Error in LINE auth:", error);
    return NextResponse.json({ error: "LINE auth failed" }, { status: 500 });
  }
}
