import { getDb } from "../../../../db";
import { bangkokDate } from "../../../../lib/booking";
import { requireAdminApi } from "../../../../lib/require-admin";
import { adjustWallet, levelOf, listUsers, updateUser } from "../../../../lib/users";
import { listTopups, reviewTopup } from "../../../../lib/topups";
import { createReceipt, listReceipts } from "../../../../lib/shop";
import { issueMessagingToken, messagingStatus, readMessagingSettings, MESSAGING_KEYS } from "../../../../lib/line-messaging";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

/**
 * สถานะ LINE Login — ระบบล็อกอินจริงอ่านจาก env (NEXT_PUBLIC_LINE_CHANNEL_ID / LINE_CHANNEL_SECRET)
 * ส่วนค่าที่บันทึกในตาราง settings ใช้เป็นข้อมูลอ้างอิง/สำรอง
 * หมายเหตุ: ไม่ส่งค่า secret ออกไปเด็ดขาด — ส่งแค่ "มี/ไม่มี" + channel id แบบปิดบางส่วน
 */
function lineLoginStatus() {
  const rows = getDb()
    .prepare("SELECT key, value FROM settings WHERE key IN (?,?,?)")
    .all("line_channel_id", "line_channel_secret", "line_oa_basic_id") as { key: string; value: string }[];
  const saved: Record<string, string> = {};
  for (const r of rows) saved[r.key] = r.value;

  const envId = (process.env.NEXT_PUBLIC_LINE_CHANNEL_ID ?? "").trim();
  const envSecret = (process.env.LINE_CHANNEL_SECRET ?? "").trim();
  const savedId = (saved.line_channel_id ?? "").trim();
  const savedSecret = (saved.line_channel_secret ?? "").trim();

  return {
    /** login ใช้งานได้จริงเมื่อ env ครบทั้งคู่ */
    ready: !!envId && !!envSecret,
    env: { channelId: !!envId, channelSecret: !!envSecret },
    saved: {
      channelId: !!savedId,
      channelSecret: !!savedSecret,
      maskedChannelId: savedId ? `${savedId.slice(0, 3)}…${savedId.slice(-3)}` : "",
      oaBasicId: (saved.line_oa_basic_id ?? "").trim(),
    },
    /** env กับค่าที่บันทึกตรงกันหรือไม่ (null = ฝั่งใดฝั่งหนึ่งว่าง) */
    match: envId && savedId ? envId === savedId : null,
    redirectUri: "/api/line-callback",
  };
}

type Resource = { table: string; columns: Record<string, string>; order: string; required: string[] };

const RESOURCES: Record<string, Resource> = {
  courts: {
    table: "courts",
    columns: { name: "name", description: "description", pricePerHour: "price_per_hour", isActive: "is_active", sortOrder: "sort_order" },
    order: "sort_order, name",
    required: ["name"],
  },
  "price-rules": {
    table: "price_rules",
    columns: { name: "name", days: "days", startTime: "start_time", endTime: "end_time", price: "price", sortOrder: "sort_order" },
    order: "sort_order, name",
    required: ["name", "days", "startTime", "endTime", "price"],
  },
  "time-slots": {
    table: "time_slots",
    columns: { startTime: "start_time", endTime: "end_time", dayOfWeek: "day_of_week", isActive: "is_active", sortOrder: "sort_order" },
    order: "day_of_week, sort_order",
    required: ["startTime", "endTime", "dayOfWeek"],
  },
  equipment: {
    table: "rental_equipment",
    columns: { name: "name", nameEn: "name_en", pricePerUnit: "price_per_unit", isActive: "is_active", sortOrder: "sort_order" },
    order: "sort_order, name",
    required: ["name", "pricePerUnit"],
  },
  "shop-categories": {
    table: "shop_categories",
    columns: { label: "label", labelEn: "label_en", emoji: "emoji", isActive: "is_active", sortOrder: "sort_order" },
    order: "sort_order, label",
    required: ["label"],
  },
  "shop-products": {
    table: "shop_products",
    columns: { name: "name", nameEn: "name_en", category: "category", price: "price", costPrice: "cost_price", stockStart: "stock_start", unit: "unit", emoji: "emoji", barcode: "barcode", isActive: "is_active", sortOrder: "sort_order" },
    order: "category, sort_order",
    required: ["name", "category", "price"],
  },
};

function normalize(value: unknown): string | number | null {
  if (typeof value === "boolean") return value ? 1 : 0;
  if (typeof value === "number") return value;
  if (value === null || value === undefined) return null;
  return String(value);
}

function listRows(res: Resource) {
  const cols = ["id", ...Object.entries(res.columns).map(([k, c]) => `${c} AS ${k}`)];
  return getDb().prepare(`SELECT ${cols.join(", ")} FROM ${res.table} ORDER BY ${res.order}`).all();
}

/** ยอดขายจริงต่อชื่อสินค้า — รวมจากรายการในบิล POS (shop_receipt_items เก็บชื่อ ณ วันที่ขาย) */
function soldQtyByName() {
  const rows = getDb().prepare("SELECT name, coalesce(sum(qty),0) qty FROM shop_receipt_items GROUP BY name").all() as {
    name: string;
    qty: number;
  }[];
  return new Map(rows.map((r) => [r.name.trim(), r.qty]));
}

/** เติม soldQty (จำนวนขายตามบิล) + stockLeft (คงเหลือ = จำนวนเริ่มต้น − ขาย, ติดลบได้) ให้รายการสินค้า */
function withStock(rows: Record<string, unknown>[]) {
  const sold = soldQtyByName();
  return rows.map((row) => {
    const soldQty = sold.get(String(row.name ?? "").trim()) ?? 0;
    return { ...row, soldQty, stockLeft: Number(row.stockStart ?? 0) - soldQty };
  });
}

function overview() {
  const db = getDb();
  const count = (t: string) => (db.prepare(`SELECT count(*) c FROM ${t}`).get() as { c: number }).c;
  const today = bangkokDate();
  const statusRows = db.prepare("SELECT status, count(*) c FROM bookings GROUP BY status").all() as { status: string; c: number }[];
  const status: Record<string, number> = { pending: 0, review: 0, cancelled: 0 };
  for (const row of statusRows) status[row.status] = row.c;
  const todayRow = db.prepare("SELECT count(*) c, coalesce(sum(total),0) revenue FROM bookings WHERE date = ? AND status != 'cancelled'").get(today) as { c: number; revenue: number };
  return {
    totals: { bookings: count("bookings"), courts: count("courts"), priceRules: count("price_rules"), timeSlots: count("time_slots"), equipment: count("rental_equipment") },
    status,
    today: { date: today, count: todayRow.c, revenue: todayRow.revenue },
    recent: db.prepare("SELECT id,name,phone,date,court,hours,total,status,slip_name AS slipName,created_at AS createdAt FROM bookings ORDER BY created_at DESC LIMIT 8").all(),
  };
}

function bookingsList() {
  return getDb()
    .prepare("SELECT id,name,phone,date,court,hours,subtotal,discount,total,status,slip_name AS slipName,created_at AS createdAt FROM bookings ORDER BY created_at DESC")
    .all()
    .map((b) => ({ ...(b as { hours: string }), hours: JSON.parse((b as { hours: string }).hours) }));
}

function slipsList() {
  return getDb().prepare("SELECT id,name,phone,date,court,total,status,slip_name AS slipName,created_at AS createdAt FROM bookings WHERE slip_key IS NOT NULL ORDER BY created_at DESC").all();
}

function lineMembers() {
  return getDb()
    .prepare(
      "SELECT u.id, u.name, u.phone, u.line_user_id AS lineUserId, u.line_display_name AS lineDisplayName, u.line_picture_url AS linePictureUrl, u.created_at AS createdAt, (SELECT count(*) FROM bookings b WHERE b.user_id = u.id) AS bookings FROM users u WHERE u.line_user_id IS NOT NULL AND u.line_user_id != '' ORDER BY u.created_at DESC",
    )
    .all();
}

function settingsMap() {
  const rows = getDb().prepare("SELECT key, value FROM settings").all() as { key: string; value: string }[];
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

async function handle(req: Request, ctx: { params: Promise<{ path?: string[] }> }) {
  const guard = await requireAdminApi(req);
  if ("response" in guard) return guard.response;
  const { path = [] } = await ctx.params;
  const db = getDb();
  const [resource, id, action] = path;
  const method = req.method;

  if (method === "GET") {
    if (resource === "overview") return json(overview());
    if (resource === "bookings") return json({ bookings: bookingsList() });
    if (resource === "slips") return json({ slips: slipsList() });
    if (resource === "settings") return json({ settings: settingsMap() });
    if (resource === "line-messaging") return json({ ...messagingStatus(), lineLogin: lineLoginStatus() });
    if (resource === "line-members") return json({ members: lineMembers() });
    if (resource === "members") return json({ members: listUsers().map((u) => ({ ...u, level: levelOf(u) })) });
    if (resource === "topups") return json({ topups: listTopups(new URL(req.url).searchParams.get("scope") ?? undefined) });
    if (resource === "shop-receipts") return json({ receipts: listReceipts() });
    const res = RESOURCES[resource];
    if (!res) return json({ error: "ไม่พบรายการ" }, 404);
    if (id) return json({ items: db.prepare(`SELECT * FROM ${res.table} WHERE id = ?`).get(id) });
    const rows = listRows(res);
    // สินค้า: แนบจำนวนขายจริงจากบิล POS + คงเหลือ (ติดลบได้) ให้หน้าตั้งค่า
    return json({ items: resource === "shop-products" ? withStock(rows as Record<string, unknown>[]) : rows });
  }

  if (method === "POST" || method === "PUT") {
    if (resource === "members" && id && action === "wallet") {
      const body = (await req.json()) as { delta?: number };
      const balance = adjustWallet(id, Math.round(body.delta ?? 0));
      return json({ ok: true, walletBalance: balance });
    }
    if (resource === "members" && id) {
      const body = (await req.json()) as Record<string, unknown>;
      const patch: Record<string, string> = {};
      for (const key of ["name", "phone", "email", "level"]) {
        if (typeof body[key] === "string") patch[key] = body[key] as string;
      }
      if (!Object.keys(patch).length) return json({ error: "ไม่มีข้อมูลที่จะแก้ไข" }, 400);
      updateUser(id, patch);
      return json({ ok: true, id });
    }
    if (resource === "shop-receipts" && !id) {
      const body = (await req.json()) as { items?: { name: string; qty: number; price: number; note?: string }[]; discount?: number; method?: string; received?: number };
      const receipt = createReceipt(body);
      return json({ ok: true, receipt }, 201);
    }
    if (resource === "topups" && id) {
      const body = (await req.json()) as { action?: string };
      if (body.action !== "approve" && body.action !== "reject")
        return json({ error: "action must be approve|reject" }, 400);
      const result = reviewTopup(id, body.action);
      if (!result.ok) return json({ error: result.error }, 400);
      return json({ ok: true, status: result.status });
    }
    if (resource === "line-messaging") {
      const body = (await req.json().catch(() => ({}))) as { channelId?: string; channelSecret?: string };
      const stored = readMessagingSettings();
      const channelId = (body.channelId ?? "").trim() || stored[MESSAGING_KEYS.channelId] || "";
      let channelSecret = (body.channelSecret ?? "").trim();
      if (!channelSecret || channelSecret === "********") {
        channelSecret = stored[MESSAGING_KEYS.channelSecret] || "";
      }
      if (!channelId || !channelSecret) return json({ error: "กรอก Channel ID และ Channel Secret ให้ครบ" }, 400);
      const result = await issueMessagingToken(channelId, channelSecret);
      if (!result.ok) return json({ error: `LINE ปฏิเสธ credentials — ${result.error}` }, 400);
      return json({ ok: true, tokenExpiresAt: result.expiresAt });
    }
    if (resource === "settings") {
      const body = (await req.json()) as Record<string, unknown>;
      const stmt = db.prepare("INSERT INTO settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value");
      for (const [key, value] of Object.entries(body)) stmt.run(key, String(value));
      return json({ ok: true, settings: settingsMap() });
    }
    if (resource === "bookings" && id) {
      const body = (await req.json()) as { status?: string };
      if (!body.status) return json({ error: "ต้องระบุสถานะ" }, 400);
      db.prepare("UPDATE bookings SET status = ? WHERE id = ?").run(body.status, id);
      return json({ ok: true });
    }
    const res = RESOURCES[resource];
    if (!res) return json({ error: "ไม่พบรายการ" }, 404);
    const body = (await req.json()) as Record<string, unknown>;

    if (id || method === "PUT") {
      if (!id) return json({ error: "ต้องระบุ id" }, 400);
      const entries = Object.entries(res.columns).filter(([k]) => body[k] !== undefined);
      if (!entries.length) return json({ error: "ไม่มีข้อมูลที่จะแก้ไข" }, 400);
      db.prepare(`UPDATE ${res.table} SET ${entries.map(([, c]) => `${c} = ?`).join(", ")} WHERE id = ?`).run(...entries.map(([k]) => normalize(body[k])), id);
      return json({ ok: true, id });
    }

    for (const field of res.required) {
      if (body[field] === undefined || body[field] === "") return json({ error: `กรุณากรอก ${field}` }, 400);
    }
    const newId = typeof body.id === "string" && body.id ? body.id : crypto.randomUUID();
    const entries = Object.entries(res.columns).filter(([k]) => body[k] !== undefined);
    const cols = ["id", ...entries.map(([, c]) => c), "created_at"];
    const vals = [newId, ...entries.map(([k]) => normalize(body[k])), new Date().toISOString()];
    db.prepare(`INSERT INTO ${res.table} (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`).run(...vals);
    return json({ ok: true, id: newId }, 201);
  }

  if (method === "DELETE") {
    const res = RESOURCES[resource];
    if (!res) return json({ error: "ไม่พบรายการ" }, 404);
    if (!id) return json({ error: "ต้องระบุ id" }, 400);
    db.prepare(`DELETE FROM ${res.table} WHERE id = ?`).run(id);
    return json({ ok: true });
  }

  return json({ error: "Method not allowed" }, 405);
}

async function wrap(req: Request, ctx: { params: Promise<{ path?: string[] }> }) {
  try {
    return await handle(req, ctx);
  } catch (e) {
    console.error("admin-api", e);
    return json({ error: "ดำเนินการไม่สำเร็จ กรุณาลองใหม่" }, 500);
  }
}

export const GET = wrap;
export const POST = wrap;
export const PUT = wrap;
export const DELETE = wrap;
