import { CUSTOMER_SESSION_COOKIE, readSessionToken } from "./session-auth";

/**
 * ตัวตนสำหรับ API สาธารณะ (การจอง/สลิป) — แยกข้อมูลต่อผู้ใช้
 * 1) ถ้ามี session ที่เซ็นชื่อแล้ว (ล็อกอิน LINE/Google) → ใช้ user id จาก session
 * 2) ถ้าไม่มี → ใช้ guest id จากคุกกี้ `p19_guest_id` (middleware เป็นคนออกให้ครั้งแรก)
 * 3) ถ้าไม่มีทั้งสอง → คืน null (ให้ API ตอบ 401 ไม่ให้เห็นข้อมูลใคร)
 *
 * หมายเหตุ: ก่อนหน้านี้ฟังก์ชันนี้คืน "local-user" คงที่ ทำให้ทุกคนเห็นข้อมูลร่วมกัน (ช่องโหว่ F1)
 */
export const ANON_USER_COOKIE = "p19_guest_id";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type Identity = { id: string; kind: "session" | "guest" };

function parseCookies(header: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    const name = part.slice(0, eq).trim();
    if (!name) continue;
    try {
      out[name] = decodeURIComponent(part.slice(eq + 1).trim());
    } catch {
      out[name] = part.slice(eq + 1).trim();
    }
  }
  return out;
}

export function resolveUserId(req: Request): Identity | null {
  const cookies = parseCookies(req.headers.get("cookie"));

  const session = readSessionToken(cookies[CUSTOMER_SESSION_COOKIE]);
  if (session?.subject) return { id: session.subject, kind: "session" };

  const guest = cookies[ANON_USER_COOKIE];
  if (guest && UUID_RE.test(guest)) return { id: guest, kind: "guest" };

  return null;
}

