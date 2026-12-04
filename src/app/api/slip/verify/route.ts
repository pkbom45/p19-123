import { NextRequest, NextResponse } from "next/server";
import { hasSlip2GoSecret, parseSlipImageDataUrl, verifySlipWithSlip2Go } from "@/lib/slip-verify-server";
import { resolveUserId } from "@/lib/current-user";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** จำกัดขนาด payload (data URL ของรูป) + จำนวนครั้ง/นาที เพื่อกันการเผา quota Slip2Go */
const MAX_BODY_BYTES = 3_000_000;
const LIMIT_PER_MINUTE = 5;

/**
 * POST /api/slip/verify — ตรวจสลิปกับ Slip2Go (secret อยู่ฝั่งเซิร์ฟเวอร์เท่านั้น)
 * ต้องมีตัวตนผู้ใช้ (session หรือ guest cookie) + rate limit 5 ครั้ง/นาที
 */
export async function POST(request: NextRequest) {
  const identity = resolveUserId(request);
  if (!identity) return NextResponse.json({ error: "ต้องเข้าสู่ระบบหรือเปิดหน้าเว็บก่อนตรวจสลิป" }, { status: 401 });

  // กันคำขอข้ามโดเมน (แนบมากับ cookie ของผู้ใช้)
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).host !== request.headers.get("host")) {
        return NextResponse.json({ error: "ต้นทางคำขอไม่ถูกต้อง" }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "ต้นทางคำขอไม่ถูกต้อง" }, { status: 403 });
    }
  }

  const limited = rateLimit(`slip-verify:${identity.id}`, LIMIT_PER_MINUTE, 60_000);
  if (!limited.ok) {
    return NextResponse.json(
      { error: "เรียกตรวจสลิปบ่อยเกินไป กรุณารอสักครู่" },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }

  const raw = await request.text().catch(() => "");
  if (!raw) return NextResponse.json({ error: "slipDataUrl is required" }, { status: 400 });
  if (raw.length > MAX_BODY_BYTES) return NextResponse.json({ error: "ไฟล์ใหญ่เกินไป (สูงสุด ~2 MB)" }, { status: 413 });

  let body: { slipDataUrl?: string; expectedAmount?: number } | null = null;
  try {
    body = JSON.parse(raw) as { slipDataUrl?: string; expectedAmount?: number };
  } catch {
    return NextResponse.json({ error: "รูปแบบข้อมูลไม่ถูกต้อง" }, { status: 400 });
  }

  if (!hasSlip2GoSecret()) return NextResponse.json({ error: "SLIP2GO_SECRET is not configured" }, { status: 500 });
  if (!body || typeof body.slipDataUrl !== "string") return NextResponse.json({ error: "slipDataUrl is required" }, { status: 400 });
  const parsed = parseSlipImageDataUrl(body.slipDataUrl);
  if (!parsed) return NextResponse.json({ error: "slipDataUrl must be a JPEG/PNG data URL" }, { status: 400 });
  const verified = await verifySlipWithSlip2Go(parsed, typeof body.expectedAmount === "number" ? body.expectedAmount : undefined);
  if (!verified.ok) return NextResponse.json({ error: "Slip verification failed", reason: verified.reason }, { status: verified.status });
  return NextResponse.json({ ok: true, ...verified.result });
}

