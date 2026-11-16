import { getDb } from "../db";
import { adjustWallet } from "./users";

export interface TopupRow {
  id: string; user_id: string; amount: number; slip_name: string; slip_key: string;
  status: string; verify_status: string | null; verify_code: string | null; verify_amount: number | null;
  verify_receiver: string | null; verify_trans_ref: string | null; verified_at: string | null;
  reviewed_at: string | null; created_at: string; updated_at: string;
}

export type TopupWithUser = TopupRow & { user_name: string | null; user_phone: string | null };

/** List top-up requests — default = pending only; scope=recent = all statuses. */
export function listTopups(scope?: string): TopupWithUser[] {
  const where = scope === "recent" ? "" : "WHERE t.status = 'pending'";
  return getDb()
    .prepare(`SELECT t.*, u.name AS user_name, u.phone AS user_phone FROM topup_requests t LEFT JOIN users u ON u.id = t.user_id ${where} ORDER BY t.created_at DESC LIMIT 100`)
    .all() as unknown as TopupWithUser[];
}

export function listTopupsForUser(userId: string): TopupRow[] {
  return getDb().prepare("SELECT * FROM topup_requests WHERE user_id = ? ORDER BY created_at DESC").all(userId) as unknown as TopupRow[];
}

export function getTopup(id: string): TopupRow | undefined {
  return getDb().prepare("SELECT * FROM topup_requests WHERE id = ?").get(id) as unknown as TopupRow | undefined;
}

/** A slip is a duplicate when another request uses the same slip fingerprint. */
export function slipFingerprint(slipDataUrl: string): string {
  let hash = 0;
  for (let i = 0; i < slipDataUrl.length; i++) hash = (hash * 31 + slipDataUrl.charCodeAt(i)) | 0;
  return String(hash);
}

export function createTopup(input: {
  userId: string; amount: number; slipName: string; slipDataUrl: string;
  verify?: { status?: string; code?: string | null; amount?: number | null; receiver?: string | null; transRef?: string | null } | null;
}): TopupRow {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const v = input.verify ?? {};
  getDb()
    .prepare(
      "INSERT INTO topup_requests (id,user_id,amount,slip_name,slip_key,status,verify_status,verify_code,verify_amount,verify_receiver,verify_trans_ref,verified_at,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)"
    )
    .run(
      id, input.userId, Math.round(input.amount), input.slipName.slice(0, 120), input.slipDataUrl, "pending",
      v.status ?? null, v.code ?? null, v.amount ?? null, v.receiver ?? null, v.transRef ?? null,
      v.status ? now : null, now, now
    );
  return getTopup(id)!;
}

/** Approve/reject a pending top-up. Approve credits the wallet (never twice for the same slip). */
export function reviewTopup(id: string, action: "approve" | "reject"): { ok: boolean; error?: string; status?: string } {
  const db = getDb();
  const topup = getTopup(id);
  if (!topup) return { ok: false, error: "ไม่พบคำขอ" };
  if (topup.status !== "pending") return { ok: false, error: "คำขอนี้ถูกตรวจแล้ว" };

  if (action === "approve") {
    const twin = db
      .prepare("SELECT id FROM topup_requests WHERE slip_key = ? AND status = 'approved' AND id != ? LIMIT 1")
      .get(topup.slip_key, id);
    if (twin) return { ok: false, error: "สลิปนี้เคยอนุมัติไปแล้ว — ห้ามใช้ซ้ำ" };
  }

  const status = action === "approve" ? "approved" : "rejected";
  db.exec("BEGIN");
  try {
    const result = db.prepare("UPDATE topup_requests SET status = ?, reviewed_at = ?, updated_at = ? WHERE id = ? AND status = 'pending'").run(status, new Date().toISOString(), new Date().toISOString(), id);
    if (!result.changes) {
      db.exec("ROLLBACK");
      return { ok: false, error: "คำขอนี้ถูกตรวจแล้ว" };
    }
    if (action === "approve") adjustWallet(topup.user_id, topup.amount);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  return { ok: true, status };
}
