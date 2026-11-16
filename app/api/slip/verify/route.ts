import { NextRequest, NextResponse } from "next/server";
import { hasSlip2GoSecret, parseSlipImageDataUrl, verifySlipWithSlip2Go } from "@/lib/slip-verify-server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Verify a slip with Slip2Go (server-only). */
export async function POST(request: NextRequest) {
  if (!hasSlip2GoSecret()) return NextResponse.json({ error: "SLIP2GO_SECRET is not configured" }, { status: 500 });
  const body = (await request.json().catch(() => null)) as { slipDataUrl?: string; expectedAmount?: number } | null;
  if (!body || typeof body.slipDataUrl !== "string") return NextResponse.json({ error: "slipDataUrl is required" }, { status: 400 });
  const parsed = parseSlipImageDataUrl(body.slipDataUrl);
  if (!parsed) return NextResponse.json({ error: "slipDataUrl must be a JPEG/PNG data URL" }, { status: 400 });
  const verified = await verifySlipWithSlip2Go(parsed, typeof body.expectedAmount === "number" ? body.expectedAmount : undefined);
  if (!verified.ok) return NextResponse.json({ error: "Slip verification failed", reason: verified.reason }, { status: verified.status });
  return NextResponse.json({ ok: true, ...verified.result });
}
