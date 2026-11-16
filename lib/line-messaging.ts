import { getDb } from "../db";

/**
 * LINE Messaging API (adapt จาก p19-arena → p19-123: getDb + ตาราง settings คีย์/ค่า)
 * เก็บ Channel ID/Secret + access token (v2.1 ~30 วัน) ไว้ใน settings
 * ใช้ใน Dashboard → LINE: ตรวจสถานะเชื่อมต่อ + issue token ใหม่เมื่อบันทึก credentials
 */

const ISSUE_URL = "https://api.line.me/v2.1/oauth/token";
const ISSUE_URL_LEGACY = "https://api.line.me/v2/oauth/accessToken";

export const MESSAGING_KEYS = {
  channelId: "line_messaging_channel_id",
  channelSecret: "line_messaging_channel_secret",
  accessToken: "line_messaging_access_token",
  refreshToken: "line_messaging_refresh_token",
  expiresAt: "line_messaging_token_expires_at",
} as const;

export function readMessagingSettings(): Record<string, string> {
  const keys = Object.values(MESSAGING_KEYS);
  const rows = getDb()
    .prepare(`SELECT key, value FROM settings WHERE key IN (${keys.map(() => "?").join(",")})`)
    .all(...keys) as { key: string; value: string }[];
  const out: Record<string, string> = {};
  for (const r of rows) out[r.key] = r.value;
  return out;
}

export function upsertSetting(key: string, value: string): void {
  getDb()
    .prepare("INSERT INTO settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value")
    .run(key, value);
}

export function messagingStatus() {
  const s = readMessagingSettings();
  const connected = !!(
    s[MESSAGING_KEYS.channelId] &&
    s[MESSAGING_KEYS.channelSecret] &&
    s[MESSAGING_KEYS.accessToken]
  );
  return {
    connected,
    channelId: connected ? s[MESSAGING_KEYS.channelId] : "",
    tokenExpiresAt: connected ? s[MESSAGING_KEYS.expiresAt] ?? null : null,
  };
}

/** issue channel access token จาก Channel ID + Secret แล้วบันทึก (v2.1 ก่อน, fallback legacy) */
export async function issueMessagingToken(
  channelId: string,
  channelSecret: string,
): Promise<{ ok: true; expiresAt: string } | { ok: false; error: string }> {
  const form = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: channelId,
    client_secret: channelSecret,
  });

  type TokenRes = {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
    error?: string;
    error_description?: string;
  };

  let res: Response;
  try {
    res = await fetch(ISSUE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
    });
  } catch (e) {
    return { ok: false, error: `เชื่อมต่อ api.line.me ไม่สำเร็จ: ${String(e)}` };
  }

  const data = (await res.json().catch(() => ({}))) as TokenRes;
  let accessToken = data.access_token;
  let refreshToken = data.refresh_token ?? "";
  let expiresIn = data.expires_in ?? 30 * 24 * 60 * 60;
  let ok = res.ok && !!accessToken;

  if (!ok) {
    try {
      const res2 = await fetch(ISSUE_URL_LEGACY, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: form.toString(),
      });
      const data2 = (await res2.json().catch(() => ({}))) as TokenRes;
      if (res2.ok && data2.access_token) {
        accessToken = data2.access_token;
        refreshToken = "";
        expiresIn = data2.expires_in ?? 30 * 24 * 60 * 60;
        ok = true;
      } else if (!accessToken) {
        const msg =
          data2.error_description || data2.error || data.error_description || data.error ||
          `LINE API ตอบ HTTP ${res.status}/${res2.status}`;
        return { ok: false, error: msg };
      }
    } catch (e) {
      return { ok: false, error: `เชื่อมต่อ api.line.me (legacy) ไม่สำเร็จ: ${String(e)}` };
    }
  }

  if (!accessToken) return { ok: false, error: "LINE ไม่ส่ง access_token กลับมา" };

  const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();
  upsertSetting(MESSAGING_KEYS.channelId, channelId);
  upsertSetting(MESSAGING_KEYS.channelSecret, channelSecret);
  upsertSetting(MESSAGING_KEYS.accessToken, accessToken);
  upsertSetting(MESSAGING_KEYS.refreshToken, refreshToken);
  upsertSetting(MESSAGING_KEYS.expiresAt, expiresAt);
  return { ok: true, expiresAt };
}
