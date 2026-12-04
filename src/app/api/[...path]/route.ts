import { getDb, transaction } from "../../../db";
import { resolveUserId } from "../../../lib/current-user";
import { del as deleteSlip, get as getSlip, put as putSlip } from "../../../lib/storage";
import { DEFAULT_CONFIG, quote, validateSelection, validateConfig, validDate, type Config } from "../../../lib/booking";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

function config(): Config {
  const row = getDb().prepare("SELECT value FROM settings WHERE key = ?").get("config") as
    | { value: string }
    | undefined;
  return row ? JSON.parse(row.value) : DEFAULT_CONFIG;
}

async function handle(req: Request) {
  const db = getDb();
  // ตัวตนต่อผู้ใช้: session (ถ้าล็อกอิน) หรือ guest id จากคุกกี้ — ไม่มีทั้งคู่ = 401
  // (เดิมใช้ "local-user" คงที่ → ทุกคนเห็นการจอง/สลิปของกันและกัน)
  const identity = resolveUserId(req);
  if (!identity) return json({ error: "ไม่พบตัวตนผู้ใช้ — เปิดหน้าเว็บอย่างน้อยหนึ่งครั้งก่อนใช้งาน" }, 401);
  const uid = identity.id;
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/api\//, "").split("/");

  if (req.method === "GET") {
    if (path[0] === "config") return json({ config: config() });
    if (path[0] === "state") {
      const profile = db.prepare("SELECT name, phone FROM profiles WHERE user_id = ?").get(uid) ?? null;
      const bookings = db
        .prepare(
          "SELECT id,name,phone,date,court,hours,subtotal,discount,total,status,slip_name AS slipName,created_at AS createdAt FROM bookings WHERE user_id = ? ORDER BY created_at DESC"
        )
        .all(uid) as Array<Record<string, unknown> & { hours: string }>;
      return json({
        profile,
        bookings: bookings.map((b) => ({ ...b, hours: JSON.parse(b.hours) })),
        config: config(),
      });
    }
    if (path[0] === "availability") {
      const date = url.searchParams.get("date");
      if (!validDate(date)) return json({ error: "วันที่ไม่ถูกต้อง" }, 400);
      const rows = db.prepare("SELECT court,hour FROM slots WHERE date = ?").all(date);
      return json({ slots: rows });
    }
    if (path[0] === "slip" && path[1]) {
      const booking = db
        .prepare("SELECT slip_key, slip_name FROM bookings WHERE id = ? AND user_id = ?")
        .get(path[1], uid) as { slip_key: string | null } | undefined;
      if (!booking?.slip_key) return json({ error: "ไม่พบสลิป" }, 404);
      const file = getSlip(booking.slip_key);
      if (!file) return json({ error: "ไม่พบไฟล์" }, 404);
      return new Response(file.body, {
        headers: {
          "Content-Type": file.contentType,
          "Content-Disposition": "inline",
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "private, no-store",
          "Content-Security-Policy": "default-src 'none'; sandbox",
        },
      });
    }
    return json({ error: "ไม่พบรายการ" }, 404);
  }

  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.headers.get("host") && new URL(origin).host !== url.host)
    return json({ error: "ต้นทางคำขอไม่ถูกต้อง" }, 403);

  if (path[0] === "profile") {
    const { name, phone } = (await req.json()) as { name?: unknown; phone?: unknown };
    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 60 ||
      typeof phone !== "string" ||
      !/^0[689]\d{8}$/.test(phone)
    )
      return json({ error: "กรุณากรอกชื่อและเบอร์มือถือไทย 10 หลักให้ถูกต้อง" }, 400);
    db.prepare(
      "INSERT INTO profiles (user_id,name,phone) VALUES (?,?,?) ON CONFLICT(user_id) DO UPDATE SET name=excluded.name,phone=excluded.phone"
    ).run(uid, name.trim(), phone);
    return json({ ok: true });
  }

  if (path[0] === "settings") {
    const cfg = (await req.json()) as Config;
    if (!validateConfig(cfg)) return json({ error: "ตรวจสอบวันที่และเวลา Peak อีกครั้ง" }, 400);
    const safe = { softStart: cfg.softStart, peakStart: cfg.peakStart, weekendPeak: cfg.weekendPeak };
    db.prepare(
      "INSERT INTO settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value"
    ).run("config", JSON.stringify(safe));
    return json({ ok: true });
  }

  if (path[0] === "bookings" && !path[1]) {
    const { date, court, hours } = (await req.json()) as { date: unknown; court: unknown; hours: number[] };
    const error = validateSelection(date, court, hours);
    if (error) return json({ error }, 400);
    const profile = db.prepare("SELECT name,phone FROM profiles WHERE user_id = ?").get(uid) as
      | { name: string; phone: string }
      | undefined;
    if (!profile) return json({ error: "กรุณาเข้าสู่ระบบด้วยเบอร์โทรก่อนจอง" }, 400);
    const q = quote(date as string, hours, config());
    const id = crypto.randomUUID();
    try {
      transaction(() => {
        db.prepare(
          "INSERT INTO bookings (id,user_id,name,phone,date,court,hours,subtotal,discount,total,status,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)"
        ).run(
          id,
          uid,
          profile.name,
          profile.phone,
          date as string,
          court as number,
          JSON.stringify([...hours].sort((a, b) => a - b)),
          q.subtotal,
          q.discount,
          q.total,
          "pending",
          new Date().toISOString()
        );
        for (const hour of hours) {
          db.prepare("INSERT INTO slots (date,court,hour,booking_id) VALUES (?,?,?,?)").run(
            date as string,
            court as number,
            hour,
            id
          );
        }
      });
    } catch (e) {
      if (String(e).includes("UNIQUE constraint"))
        return json({ error: "ช่วงเวลานี้เพิ่งถูกจอง กรุณาเลือกเวลาอื่น" }, 409);
      throw e;
    }
    return json({ ok: true, id, ...q }, 201);
  }

  if (path[0] === "bookings" && path[1] && path[2] === "cancel") {
    const booking = db.prepare("SELECT id,status FROM bookings WHERE id = ? AND user_id = ?").get(path[1], uid) as
      | { id: string }
      | undefined;
    if (!booking) return json({ error: "ไม่พบรายการจอง" }, 404);
    transaction(() => {
      db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ? AND user_id = ?").run(booking.id, uid);
      db.prepare("DELETE FROM slots WHERE booking_id = ?").run(booking.id);
    });
    return json({ ok: true });
  }

  if (path[0] === "bookings" && path[1] && path[2] === "slip") {
    const booking = db
      .prepare("SELECT id,status,slip_key FROM bookings WHERE id = ? AND user_id = ?")
      .get(path[1], uid) as { id: string; status: string; slip_key: string | null } | undefined;
    if (!booking || booking.status === "cancelled")
      return json({ error: "รายการนี้ไม่สามารถแนบสลิปได้" }, 400);
    if (Number(req.headers.get("content-length") || 0) > 6 * 1024 * 1024)
      return json({ error: "ไฟล์ต้องมีขนาดไม่เกิน 5 MB" }, 400);
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File) || !file.size || file.size > 5 * 1024 * 1024)
      return json({ error: "เลือกไฟล์ JPG, PNG หรือ PDF ขนาดไม่เกิน 5 MB" }, 400);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const type =
      bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
        ? "image/jpeg"
        : bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71
          ? "image/png"
          : new TextDecoder().decode(bytes.slice(0, 5)) === "%PDF-"
            ? "application/pdf"
            : null;
    if (!type) return json({ error: "รองรับเฉพาะไฟล์ JPG, PNG และ PDF ที่ถูกต้อง" }, 400);
    const storedKey = putSlip(`slips/${uid}/${booking.id}/${crypto.randomUUID()}`, bytes, type);
    try {
      const result = db
        .prepare(
          "UPDATE bookings SET slip_key = ?,slip_name = ?,status = 'review' WHERE id = ? AND user_id = ? AND status != 'cancelled'"
        )
        .run(storedKey, file.name.slice(0, 120), booking.id, uid);
      if (!result.changes) {
        deleteSlip(storedKey);
        return json({ error: "รายการถูกยกเลิกแล้ว" }, 409);
      }
    } catch (e) {
      deleteSlip(storedKey);
      throw e;
    }
    if (booking.slip_key) deleteSlip(booking.slip_key);
    return json({ ok: true });
  }

  return json({ error: "ไม่พบรายการ" }, 404);
}

export async function GET(req: Request) {
  try {
    return await handle(req);
  } catch (e) {
    console.error("booking-api", e);
    return json({ error: "โหลดข้อมูลไม่สำเร็จ กรุณาลองใหม่" }, 500);
  }
}

export async function POST(req: Request) {
  try {
    return await handle(req);
  } catch (e) {
    console.error("booking-api", e);
    return json({ error: "บันทึกไม่สำเร็จ กรุณาลองใหม่" }, 500);
  }
}
