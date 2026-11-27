/**
 * Rate limit แบบ in-memory (พอสำหรับ 1 instance / self-host)
 * ใช้กับ endpoint ที่มีต้นทุนจริง (เช่น ตรวจสลิปกับ Slip2Go) กันการเผา quota
 * หมายเหตุ: ถ้าสเกลหลาย container ต้องเปลี่ยนเป็น Redis/Upstash
 */
type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const MAX_KEYS = 5000;

export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  retryAfterSec: number;
}

export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();

  // กัน Map โตไม่จำกัด — เก็บกวาดรายการที่หมดอายุเมื่อเกินเพดาน
  if (buckets.size > MAX_KEYS) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
  }

  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1, retryAfterSec: 0 };
  }
  if (bucket.count >= limit) {
    return { ok: false, remaining: 0, retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
  }
  bucket.count += 1;
  return { ok: true, remaining: limit - bucket.count, retryAfterSec: 0 };
}
