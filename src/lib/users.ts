import { getDb } from "../db";
import { resolveProfileLevel, type ProfileLevel } from "./permissions";

export interface UserRow {
  id: string;
  line_user_id: string | null;
  line_display_name: string | null;
  line_picture_url: string | null;
  google_id: string | null;
  google_name: string | null;
  google_picture_url: string | null;
  name: string | null;
  phone: string | null;
  email: string | null;
  wallet_balance: number;
  wallet_code: string | null;
  level: string;
  created_at: string;
  updated_at: string;
}

export function getUser(id: string): UserRow | undefined {
  return getDb().prepare("SELECT * FROM users WHERE id = ?").get(id) as UserRow | undefined;
}
export function getUserByGoogleId(googleId: string): UserRow | undefined {
  return getDb().prepare("SELECT * FROM users WHERE google_id = ?").get(googleId) as UserRow | undefined;
}
export function getUserByLineId(lineUserId: string): UserRow | undefined {
  return getDb().prepare("SELECT * FROM users WHERE line_user_id = ?").get(lineUserId) as UserRow | undefined;
}
export function listUsers(): UserRow[] {
  return getDb().prepare("SELECT * FROM users ORDER BY created_at DESC").all() as unknown as UserRow[];
}
export function levelOf(user: { level?: string | null; name?: string | null; email?: string | null }): ProfileLevel {
  return resolveProfileLevel(user);
}

function insert(fields: Partial<UserRow> & { id: string }): UserRow {
  const now = new Date().toISOString();
  getDb()
    .prepare(
      "INSERT INTO users (id,line_user_id,line_display_name,line_picture_url,google_id,google_name,google_picture_url,name,phone,email,wallet_balance,wallet_code,level,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)"
    )
    .run(
      fields.id, fields.line_user_id ?? null, fields.line_display_name ?? null, fields.line_picture_url ?? null,
      fields.google_id ?? null, fields.google_name ?? null, fields.google_picture_url ?? null,
      fields.name ?? null, fields.phone ?? null, fields.email ?? null,
      fields.wallet_balance ?? 0, fields.wallet_code ?? null, fields.level ?? "user", now, now
    );
  return getUser(fields.id)!;
}

/** Create or update a user from a Google sign-in. */
export function upsertGoogleUser(input: { googleId: string; name?: string | null; email?: string | null; picture?: string | null }): UserRow {
  const existing = getUserByGoogleId(input.googleId);
  if (existing) {
    getDb()
      .prepare("UPDATE users SET google_name = COALESCE(?, google_name), google_picture_url = COALESCE(?, google_picture_url), email = COALESCE(?, email), updated_at = ? WHERE id = ?")
      .run(input.name ?? null, input.picture ?? null, input.email ?? null, new Date().toISOString(), existing.id);
    return getUser(existing.id)!;
  }
  return insert({
    id: crypto.randomUUID(), google_id: input.googleId, google_name: input.name ?? null,
    google_picture_url: input.picture ?? null, name: input.name ?? null, email: input.email ?? null,
  });
}

/** Create or update a user from a LINE login. */
export function upsertLineUser(input: { lineUserId: string; displayName?: string | null; pictureUrl?: string | null }): UserRow {
  const existing = getUserByLineId(input.lineUserId);
  if (existing) {
    getDb()
      .prepare("UPDATE users SET line_display_name = COALESCE(?, line_display_name), line_picture_url = COALESCE(?, line_picture_url), updated_at = ? WHERE id = ?")
      .run(input.displayName ?? null, input.pictureUrl ?? null, new Date().toISOString(), existing.id);
    return getUser(existing.id)!;
  }
  return insert({
    id: crypto.randomUUID(), line_user_id: input.lineUserId, line_display_name: input.displayName ?? null,
    line_picture_url: input.pictureUrl ?? null, name: input.displayName ?? null,
  });
}

export function updateUser(id: string, fields: Partial<Pick<UserRow, "name" | "phone" | "email" | "level" | "google_id" | "google_name" | "google_picture_url" | "wallet_code">>): UserRow | undefined {
  const entries = Object.entries(fields).filter(([, v]) => v !== undefined);
  if (entries.length) {
    getDb()
      .prepare(`UPDATE users SET ${entries.map(([k]) => `${k} = ?`).join(", ")}, updated_at = ? WHERE id = ?`)
      .run(...entries.map(([, v]) => (v as string | null) ?? null), new Date().toISOString(), id);
  }
  return getUser(id);
}

/** Add (or subtract) to a wallet balance and return the new balance. */
export function adjustWallet(id: string, delta: number): number {
  getDb().prepare("UPDATE users SET wallet_balance = wallet_balance + ?, updated_at = ? WHERE id = ?").run(delta, new Date().toISOString(), id);
  return getUser(id)?.wallet_balance ?? 0;
}
