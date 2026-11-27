/**
 * ตรวจ Environment Variables ตอนเริ่มระบบ (backend/db)
 * - error = ต้องแก้ก่อนใช้งาน production
 * - warning = ฟีเจอร์นั้นจะใช้ไม่ได้ แต่เว็บยังรันได้
 * ไม่มีการ log ค่าจริง — แสดงเฉพาะชื่อคีย์
 */
export interface EnvStatus {
  ok: boolean;
  errors: string[];
  warnings: string[];
  /** สรุปสำหรับ health check (ไม่มีค่า secret) */
  summary: { required: boolean; optionalMissing: string[] };
}

const OPTIONAL_KEYS: [string, string][] = [
  ["GOOGLE_CLIENT_ID", "Google login"],
  ["GOOGLE_CLIENT_SECRET", "Google login"],
  ["NEXT_PUBLIC_LINE_CHANNEL_ID", "LINE Login"],
  ["LINE_CHANNEL_SECRET", "LINE Login"],
  ["SLIP2GO_SECRET", "ตรวจสลิปอัตโนมัติ"],
  ["SLIP2GO_BASE_URL", "ตรวจสลิปอัตโนมัติ"],
];

export function validateEnv(env: NodeJS.ProcessEnv = process.env): EnvStatus {
  const errors: string[] = [];
  const warnings: string[] = [];
  const value = (key: string) => (env[key] ?? "").trim();
  const isProd = env.NODE_ENV === "production";

  // AUTH_SECRET = ใช้เซ็น session cookie → ต้องมีและยาวพอ (บังคับเฉพาะ production)
  const secret = value("AUTH_SECRET");
  if (!secret) {
    (isProd ? errors : warnings).push("AUTH_SECRET ว่าง — session cookie ไม่ปลอดภัย ต้องตั้งก่อน production");
  } else if (secret.length < 16) {
    errors.push("AUTH_SECRET สั้นเกินไป (ต้องยาว ≥ 16 ตัวอักษร)");
  }

  const optionalMissing: string[] = [];
  for (const [key] of OPTIONAL_KEYS) {
    if (!value(key)) {
      optionalMissing.push(key);
      warnings.push(`${key} ว่าง — ${OPTIONAL_KEYS.find(([k]) => k === key)?.[1] ?? ""} จะใช้งานไม่ได้`);
    }
  }

  const siteUrl = value("NEXT_PUBLIC_SITE_URL");
  if (siteUrl && !/^https?:\/\//i.test(siteUrl)) {
    errors.push("NEXT_PUBLIC_SITE_URL ต้องขึ้นต้นด้วย http:// หรือ https://");
  }

  // ฐานข้อมูล SQLite (data/app.db) — ตรวจว่าโฟลเดอร์ data เขียนได้
  const dbPath = `${process.cwd()}/data`;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fs = require("node:fs") as typeof import("node:fs");
    fs.mkdirSync(dbPath, { recursive: true });
    fs.accessSync(dbPath, fs.constants.W_OK);
  } catch {
    errors.push(`โฟลเดอร์ฐานข้อมูลเขียนไม่ได้: ${dbPath}`);
  }

  return { ok: errors.length === 0, errors, warnings, summary: { required: isProd, optionalMissing } };
}
