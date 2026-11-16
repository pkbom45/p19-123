"use client";

import { useEffect, useState } from "react";
import { api, Badge, Btn, Card, Empty, Field, Input } from "./ui";

type LineLoginStatus = {
  ready: boolean;
  env: { channelId: boolean; channelSecret: boolean };
  saved: { channelId: boolean; channelSecret: boolean; maskedChannelId: string; oaBasicId: string };
  match: boolean | null;
  redirectUri: string;
};
type MsgStatus = { connected: boolean; channelId: string; tokenExpiresAt: string | null; lineLogin?: LineLoginStatus };
type LineMember = {
  id: string; name: string | null; phone: string | null; lineUserId: string;
  lineDisplayName: string | null; linePictureUrl: string | null; createdAt: string; bookings: number;
};

/** หมวด admin → LINE: LINE Login credentials, Messaging API (issue token), ลิงก์แชท OA, สมาชิก LINE */
export function LinePanel() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<MsgStatus | null>(null);
  const [members, setMembers] = useState<LineMember[]>([]);
  const [msgId, setMsgId] = useState("");
  const [msgSecret, setMsgSecret] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  async function load() {
    try {
      const [s, st, lm] = await Promise.all([
        api<{ settings: Record<string, string> }>("settings"),
        api<MsgStatus>("line-messaging"),
        api<{ members: LineMember[] }>("line-members"),
      ]);
      setSettings(s.settings);
      setStatus(st);
      setMembers(lm.members);
      setMsgId(st.channelId || s.settings.line_messaging_channel_id || "");
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }
  useEffect(() => { void load(); }, []);

  const oaBasic = (settings.line_oa_basic_id || "").trim() || "@323xcbvy";
  const oaId = oaBasic.replace(/^@/, "");
  const managerUrl = `https://manager.line.biz/account/@${oaId}/chat`;
  const customerUrl = `https://line.me/R/oaMessage/%40${oaId}/`;

  const set = (k: string, v: string) => setSettings((s) => ({ ...s, [k]: v }));

  /** สถานะ LINE Login (จาก env + ค่าที่บันทึก) — คำนวณใหม่ทุกครั้งที่โหลด/บันทึก */
  const login = status?.lineLogin;
  const loginBadge: { tone: "green" | "red" | "soft"; text: string } = !login
    ? { tone: "soft", text: "○ กำลังตรวจสอบ" }
    : login.ready
      ? { tone: "green", text: "● พร้อมใช้งาน (env ครบ)" }
      : login.env.channelId || login.saved.channelId
        ? { tone: "red", text: "● ยังไม่ครบ — login ไม่ได้" }
        : { tone: "soft", text: "○ ยังไม่ตั้งค่า" };
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const redirectUri = `${origin}${login?.redirectUri ?? "/api/line-callback"}`;

  async function saveLogin() {
    setBusy(true); setError(""); setNote("");
    try {
      await api("settings", {
        method: "POST",
        body: JSON.stringify({
          line_channel_id: settings.line_channel_id ?? "",
          line_channel_secret: settings.line_channel_secret ?? "",
          line_oa_basic_id: settings.line_oa_basic_id ?? "",
        }),
      });
      setNote("บันทึก LINE Login แล้ว · อัปเดตสถานะเรียบร้อย");
      await load();
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }

  async function saveMessaging() {
    setBusy(true); setError(""); setNote("");
    try {
      await api<{ tokenExpiresAt: string }>("line-messaging", {
        method: "POST",
        body: JSON.stringify({ channelId: msgId, channelSecret: msgSecret }),
      });
      setNote("เชื่อมต่อ Messaging API สำเร็จ (issue token แล้ว)");
      setMsgSecret("");
      await load();
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }

  async function copy(text: string) {
    try { await navigator.clipboard.writeText(text); setNote("คัดลอกลิงก์แล้ว"); }
    catch { setError("คัดลอกไม่สำเร็จ"); }
  }

  return (
    <div className="flex flex-col gap-4">
      {error && <p className="text-xs" style={{ color: "#dc2626" }}>{error}</p>}
      {note && <Badge tone="green">{note}</Badge>}

      <Card
        title="LINE Login (Channel ID / Secret)"
        actions={
          <span className="flex items-center gap-2">
            <Badge tone={loginBadge.tone}>{loginBadge.text}</Badge>
            <Btn size="sm" variant="soft" onClick={() => void load()} disabled={busy} aria-label="อัปเดตสถานะ LINE Login">
              อัปเดตสถานะ
            </Btn>
          </span>
        }
      >
        <p className="mb-3 text-xs" style={{ color: "var(--muted)" }}>
          ระบบล็อกอินด้วย LINE ใช้งานจริงจากค่า env (NEXT_PUBLIC_LINE_CHANNEL_ID / LINE_CHANNEL_SECRET) —
          ค่าที่กรอกด้านล่างถูกบันทึกในตาราง settings ไว้ใช้อ้างอิง/สำรอง
        </p>

        {/* สถานะโดยละเอียด — เซิร์ฟเวอร์ส่งมาแค่ "มี/ไม่มี" + channel id แบบปิดบางส่วน (ไม่ส่ง secret) */}
        <div className="mb-3 grid gap-2 sm:grid-cols-2">
          <div className="rounded-lg border p-2" style={{ borderColor: "var(--line)" }}>
            <p className="mb-1 text-xs font-bold" style={{ color: "var(--navy)" }}>ใช้งานจริง (env)</p>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span style={{ color: "var(--muted)" }}>Channel ID</span>
              <Badge tone={login?.env.channelId ? "green" : "red"}>{login ? (login.env.channelId ? "มีค่า" : "ว่าง") : "—"}</Badge>
              <span style={{ color: "var(--muted)" }}>Channel Secret</span>
              <Badge tone={login?.env.channelSecret ? "green" : "red"}>{login ? (login.env.channelSecret ? "มีค่า" : "ว่าง") : "—"}</Badge>
            </div>
          </div>
          <div className="rounded-lg border p-2" style={{ borderColor: "var(--line)" }}>
            <p className="mb-1 text-xs font-bold" style={{ color: "var(--navy)" }}>บันทึกในระบบ (settings)</p>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span style={{ color: "var(--muted)" }}>Channel ID</span>
              <Badge tone={login?.saved.channelId ? "green" : "soft"}>
                {login?.saved.channelId ? login.saved.maskedChannelId : "ยังไม่มี"}
              </Badge>
              <span style={{ color: "var(--muted)" }}>Channel Secret</span>
              <Badge tone={login?.saved.channelSecret ? "green" : "soft"}>{login?.saved.channelSecret ? "บันทึกแล้ว" : "ยังไม่มี"}</Badge>
            </div>
          </div>
        </div>

        {login?.match === false && (
          <p className="mb-3 text-xs" style={{ color: "#92400e" }}>
            ⚠ ค่า Channel ID ใน env ไม่ตรงกับค่าที่บันทึกไว้ — ระบบล็อกอินจะใช้ค่า env
          </p>
        )}

        <div className="grid gap-3 md:grid-cols-2">
          <Field label="LINE Channel ID">
            <Input value={settings.line_channel_id ?? ""} onChange={(e) => set("line_channel_id", e.target.value)} placeholder="2011357077" />
          </Field>
          <Field label="LINE Channel Secret">
            <Input type="password" value={settings.line_channel_secret ?? ""} onChange={(e) => set("line_channel_secret", e.target.value)} placeholder="••••••••••••" />
          </Field>
          <Field label="LINE OA Basic ID">
            <Input value={settings.line_oa_basic_id ?? ""} onChange={(e) => set("line_oa_basic_id", e.target.value)} placeholder="@323xcbvy" />
          </Field>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Btn onClick={saveLogin} disabled={busy}>บันทึก LINE Login</Btn>
          <Btn variant="ghost" onClick={() => copy(redirectUri)}>คัดลอก Redirect URI</Btn>
        </div>
        <p className="mt-2 text-xs" style={{ color: "var(--muted)" }}>
          Redirect URI ที่ต้องใส่ใน LINE Developers Console: <b style={{ color: "var(--ink)" }}>{redirectUri}</b>
        </p>
      </Card>

      <Card
        title="Messaging API (push ข้อความ)"
        actions={
          <Badge tone={status?.connected ? "green" : "soft"}>
            {status?.connected ? "● เชื่อมต่อแล้ว" : "○ ยังไม่เชื่อมต่อ"}
          </Badge>
        }
      >
        <p className="mb-3 text-xs" style={{ color: "var(--muted)" }}>
          บันทึก Channel ID/Secret ของ Messaging API — ระบบจะ issue access token (~30 วัน) กับ LINE ทันที
        </p>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Messaging Channel ID">
            <Input value={msgId} onChange={(e) => setMsgId(e.target.value)} placeholder={status?.channelId || "channel id"} />
          </Field>
          <Field label="Messaging Channel Secret">
            <Input type="password" value={msgSecret} onChange={(e) => setMsgSecret(e.target.value)} placeholder="******** (เว้นว่าง = ใช้ค่าเดิม)" />
          </Field>
        </div>
        <p className="mt-2 text-xs" style={{ color: "var(--muted)" }}>
          Token หมดอายุ: {status?.tokenExpiresAt ? new Date(status.tokenExpiresAt).toLocaleString("th-TH") : "—"}
        </p>
        <div className="mt-3"><Btn onClick={saveMessaging} disabled={busy}>บันทึก + เชื่อมต่อ</Btn></div>
      </Card>

      <Card title="ลิงก์แชท LINE OA">
        <div className="flex flex-wrap items-center gap-2">
          <Btn variant="soft" onClick={() => window.open(managerUrl, "_blank", "noopener,noreferrer")}>LINE OA Manager</Btn>
          <Btn variant="soft" onClick={() => window.open(customerUrl, "_blank", "noopener,noreferrer")}>ลิงก์แชทสำหรับลูกค้า</Btn>
          <Btn variant="ghost" onClick={() => copy(customerUrl)}>คัดลอกลิงก์</Btn>
        </div>
        <p className="mt-2 text-xs" style={{ color: "var(--muted)" }}>OA: {oaBasic} — ลิงก์นี้เปิดแชทเท่านั้น ไม่ได้ดึงข้อความมาแสดง</p>
      </Card>

      <Card title={`สมาชิก LINE Login (${members.length})`}>
        {members.length === 0 ? <Empty>ยังไม่มีสมาชิกที่ login ด้วย LINE</Empty> : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {members.map((m) => (
              <div key={m.id} className="flex items-center gap-3 rounded-lg border p-3" style={{ borderColor: "var(--line)" }}>
                {m.linePictureUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={m.linePictureUrl} alt={m.lineDisplayName || m.name || "LINE user"} className="h-10 w-10 shrink-0 rounded-full border object-cover" />
                ) : (
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-semibold" style={{ background: "var(--blue-light)", color: "var(--navy)" }}>
                    {(m.lineDisplayName || m.name || "?").charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold" style={{ color: "var(--navy)" }}>{m.lineDisplayName || m.name || "ไม่ทราบชื่อ"}</p>
                  <p className="truncate text-xs" style={{ color: "var(--muted)" }}>{m.phone || m.lineUserId}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-xs font-bold" style={{ color: "var(--green)" }}>{m.bookings} จอง</p>
                  <p className="text-[11px]" style={{ color: "var(--muted)" }}>{new Date(m.createdAt).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "2-digit" })}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
