import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUser, getUserByGoogleId, updateUser, upsertGoogleUser } from "@/lib/users";
import { getCustomerSession, setSessionCookie } from "@/lib/session-auth";

/** Bridge after Google sign-in: create/update the User row and issue the app session cookie. */
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  const googleId = (session?.user as { googleId?: string } | undefined)?.googleId;
  if (!session || !googleId) return NextResponse.json({ error: "Sign-in required" }, { status: 401 });

  const email = session.user?.email ?? null;
  const name = session.user?.name ?? null;
  const picture = session.user?.image ?? null;

  try {
    // Link mode: an existing customer session means the user is linking Gmail to their profile.
    const customer = getCustomerSession(request);
    if (customer) {
      const current = getUser(customer.subject);
      if (current) {
        if (current.google_id && current.google_id !== googleId)
          return NextResponse.json({ error: "โปรไฟล์นี้ผูกบัญชี Google อื่นไว้แล้ว กรุณาติดต่อเจ้าหน้าที่" }, { status: 409 });
        if (!current.google_id) {
          const owner = getUserByGoogleId(googleId);
          if (owner && owner.id !== current.id)
            return NextResponse.json({ error: "บัญชี Google นี้ผูกกับโปรไฟล์อื่นอยู่แล้ว" }, { status: 409 });
        }
        const linked = updateUser(current.id, { google_id: googleId, google_name: name, google_picture_url: picture, email: email ?? current.email });
        return NextResponse.json({ id: linked?.id, name: linked?.google_name ?? linked?.name, email: linked?.email, walletBalance: linked?.wallet_balance, linkedToExisting: true });
      }
    }

    const user = upsertGoogleUser({ googleId, name, email, picture });
    const response = NextResponse.json({ id: user.id, name: user.google_name ?? user.name, email: user.email, walletBalance: user.wallet_balance });
    setSessionCookie(response, user.id);
    return response;
  } catch (error) {
    console.error("Failed to sync Google session", error);
    return NextResponse.json({ error: "Failed to sync Google session" }, { status: 500 });
  }
}
