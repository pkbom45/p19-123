import { getDb } from "../db";

export interface ReceiptItem { name: string; qty: number; price: number; note?: string | null }

export function listProducts() {
  return getDb().prepare("SELECT id,name,name_en AS nameEn,category,price,unit,emoji,barcode,is_active AS isActive,sort_order AS sortOrder FROM shop_products ORDER BY category, sort_order").all();
}

export function listReceipts() {
  const db = getDb();
  const receipts = db.prepare("SELECT id,code,no,subtotal,discount,total,method,received,change,item_count AS itemCount,sold_at AS soldAt FROM shop_receipts ORDER BY sold_at DESC LIMIT 100").all() as unknown as Record<string, unknown>[];
  return receipts.map((r) => ({
    ...r,
    items: db.prepare("SELECT name,qty,price,note FROM shop_receipt_items WHERE receipt_id = ?").all(r.id as string),
  }));
}

/** Create a POS receipt (S-YYMM### code, monthly running number). */
export function createReceipt(input: { items?: ReceiptItem[]; discount?: number; method?: string; received?: number }) {
  const db = getDb();
  const items = (input.items ?? []).filter((i) => i && i.qty > 0 && i.price >= 0);
  if (!items.length) throw new Error("ไม่มีรายการสินค้า");
  const subtotal = items.reduce((s, i) => s + i.qty * i.price, 0);
  const discount = Math.max(0, Math.round(input.discount ?? 0));
  const total = Math.max(0, subtotal - discount);
  const received = Math.round(input.received ?? total);
  const change = Math.max(0, received - total);
  const itemCount = items.reduce((s, i) => s + i.qty, 0);
  const now = new Date();
  const yymm = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, "0")}`;
  const row = db.prepare("SELECT coalesce(max(no),0) n FROM shop_receipts WHERE code LIKE ?").get(`S-${yymm}%`) as { n: number };
  const no = row.n + 1;
  const code = `S-${yymm}${String(no).padStart(3, "0")}`;
  const id = crypto.randomUUID();
  db.exec("BEGIN");
  try {
    db.prepare("INSERT INTO shop_receipts (id,code,no,subtotal,discount,total,method,received,change,item_count,sold_at,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)").run(
      id, code, no, subtotal, discount, total, input.method ?? "cash", received, change, itemCount, now.toISOString(), now.toISOString()
    );
    for (const item of items) {
      db.prepare("INSERT INTO shop_receipt_items (id,receipt_id,name,qty,price,note) VALUES (?,?,?,?,?,?)").run(
        crypto.randomUUID(), id, item.name, item.qty, item.price, item.note ?? null
      );
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  return { id, code, no, subtotal, discount, total, received, change, itemCount };
}
