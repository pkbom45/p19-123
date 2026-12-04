import { getDb } from "@/db";
import { validateEnv } from "@/lib/env";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Health check สำหรับ monitoring / docker healthcheck
 * - 200 = ฐานข้อมูลตอบสนอง
 * - 503 = ฐานข้อมูลไม่ตอบ (container ควรถูก restart)
 * ไม่เปิดเผยค่า secret — ส่งเฉพาะชื่อคีย์ที่ยังไม่ตั้ง
 */
export async function GET() {
  const start = Date.now();
  let dbOk = false;
  let dbError = "";
  try {
    getDb().prepare("SELECT 1 AS ok").get();
    dbOk = true;
  } catch (e) {
    dbError = (e as Error).message;
  }

  const env = validateEnv();
  return Response.json(
    {
      ok: dbOk,
      service: "p19-123",
      version: process.env.npm_package_version ?? "1.0.0",
      env: process.env.NODE_ENV,
      uptimeSec: Math.round(process.uptime()),
      db: { ok: dbOk, latencyMs: Date.now() - start, error: dbError || undefined },
      config: { envOk: env.ok, warnings: env.warnings.length, optionalMissing: env.summary.optionalMissing },
      time: new Date().toISOString(),
    },
    { status: dbOk ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
