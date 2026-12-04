import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/users";
import { getCustomerSession } from "@/lib/session-auth";
import { createTopup, listTopupsForUser } from "@/lib/topups";
import { parseSlipImageDataUrl, verifySlipWithSlip2Go } from "@/lib/slip-verify-server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const session = getCustomerSession(request);
  const user = session ? getUser(session.subject) : undefined;
  if (!user) return NextResponse.json({ error: "ต้องเข้าสู่ระบบก่อน" }, { status: 401 });
  return NextResponse.json({ topups: listTopupsForUser(user.id), walletBalance: user.wallet_balance });
}

export async function POST(request: NextRequest) {
  const session = getCustomerSession(request);
  const user = session ? getUser(session.subject) : undefined;
  if (!user) return NextResponse.json({ error: "ต้องเข้าสู่ระบบก่อน" }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as { amount?: number; slipDataUrl?: string; slipName?: string };
  const amount = Math.round(Number(body.amount ?? 0));
  if (!amount || amount <= 0) return NextResponse.json({ error: "ระบุยอดเงินให้ถูกต้อง" }, { status: 400 });
  const parsed = typeof body.slipDataUrl === "string" ? parseSlipImageDataUrl(body.slipDataUrl) : null;
  if (!parsed) return NextResponse.json({ error: "แนบสลิปเป็นรูป JPEG/PNG" }, { status: 400 });

  // Verify server-side (never trust a client-supplied result).
  const verified = await verifySlipWithSlip2Go(parsed, amount);
  const verify = verified.ok
    ? { status: verified.result.found && !verified.result.duplicate ? "ok" : "fail", code: verified.result.code, amount: verified.result.amount, receiver: verified.result.receiverText, transRef: verified.result.transRef }
    : { status: "error", code: null, amount: null, receiver: null, transRef: null };

  const topup = createTopup({ userId: user.id, amount, slipName: body.slipName || "payment-slip", slipDataUrl: body.slipDataUrl as string, verify });
  return NextResponse.json({ ok: true, topup }, { status: 201 });
}
