"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Clock, RefreshCw, Wallet } from "lucide-react";
import { api, Badge, Btn, C, Card, Empty, Field, Input, Table, Td } from "./ui";
import { SlipDialog } from "./slip-dialog";

interface Member {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  level: string;
  wallet_balance: number;
  wallet_code: string | null;
  google_id: string | null;
  line_user_id: string | null;
  line_display_name: string | null;
  created_at: string;
}

interface Topup {
  id: string;
  user_id: string;
  amount: number;
  slip_name: string;
  slip_key: string;
  status: string;
  verify_status: string | null;
  verify_amount: number | null;
  user_name: string | null;
  user_phone: string | null;
  created_at: string;
  reviewed_at: string | null;
}

type Scope = "pending" | "recent";

const baht = (n: number) => `${n.toLocaleString("th-TH")} ฿`;
const isAdminLevel = (level: string) => level === "admin" || level === "super_admin";

/** ป้ายระดับผู้ใช้ + ช่องทางที่เชื่อมต่อ (เชื่อมกับหน้า /dashboard/user) */
function UserMeta({ m }: { m: Member }) {
  return (
    <span className="flex flex-wrap items-center gap-1">
      <Badge tone={isAdminLevel(m.level) ? "green" : "soft"}>{isAdminLevel(m.level) ? "admin" : "user"}</Badge>
      <Badge tone={m.google_id ? "green" : "soft"}>Gmail</Badge>
      <Badge tone={m.line_user_id ? "green" : "soft"}>LINE</Badge>
    </span>
  );
}

/**
 * กระเป๋าเงิน / เติมเงิน (/dashboard/topups) — ย้ายระบบ wallet เต็มจาก p19-arena (3001)
 *  - สรุปยอดกระเป๋ารวม + คำขอรออนุมัติ
 *  - ตารางกระเป๋าสมาชิก (ผูกกับผู้ใช้: ระดับ + ช่องทาง Gmail/LINE + ลิงก์ไปหน้าผู้ใช้)
 *  - คำขอเติมเงิน: ตรวจสลิป / อนุมัติ (เข้ากระเป๋าทันที) / ปฏิเสธ + เตือนสลิปซ้ำ
 */
export function WalletPanel() {
  const [members, setMembers] = useState<Member[]>([]);
  const [topups, setTopups] = useState<Topup[]>([]);
  const [scope, setScope] = useState<Scope>("pending");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [slip, setSlip] = useState<string | null>(null);
  /** ผู้ใช้ที่กำลังปรับยอด + ค่าที่กรอก (null = ปิดกล่อง) */
  const [adjust, setAdjust] = useState<{ user: Member; amount: string } | null>(null);

  const load = useCallback(async (nextScope: Scope = scope) => {
    setLoading(true);
    try {
      const [m, t] = await Promise.all([
        api<{ members: Member[] }>("members"),
        api<{ topups: Topup[] }>(`topups?scope=${nextScope}`),
      ]);
      setMembers(m.members);
      setTopups(t.topups);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [scope]);

  useEffect(() => { void load(scope); }, [load, scope]);

  /** ปรับยอดกระเป๋า (บวก/ลบ) — POST /api/admin/members/:id/wallet */
  async function submitAdjust() {
    if (!adjust) return;
    const delta = Number(adjust.amount);
    if (!Number.isFinite(delta) || delta === 0) {
      setError("กรอกจำนวนเงินที่จะปรับ (บวก = เพิ่ม, ลบ = ลด)");
      return;
    }
    setBusyId(adjust.user.id);
    setError("");
    setNotice("");
    try {
      await api(`members/${adjust.user.id}/wallet`, { method: "POST", body: JSON.stringify({ delta }) });
      setNotice(`${delta > 0 ? "เพิ่ม" : "ลด"} ${baht(Math.abs(delta))} ให้ ${adjust.user.name ?? adjust.user.email ?? "ผู้ใช้"} แล้ว`);
      setAdjust(null);
      await load(scope);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  /** อนุมัติ/ปฏิเสธคำขอเติมเงิน — POST /api/admin/topups/:id */
  async function review(id: string, action: "approve" | "reject") {
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      await api(`topups/${id}`, { method: "POST", body: JSON.stringify({ action }) });
      setNotice(action === "approve" ? "อนุมัติแล้ว — ยอดเข้ากระเป๋าลูกค้า" : "ปฏิเสธคำขอแล้ว");
      await load(scope);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  const stats = useMemo(() => {
    const balanceTotal = members.reduce((sum, m) => sum + (m.wallet_balance ?? 0), 0);
    const pending = topups.filter((t) => t.status === "pending");
    const approved = topups.filter((t) => t.status === "approved");
    return {
      balanceTotal,
      members: members.length,
      pendingCount: pending.length,
      pendingAmount: pending.reduce((s, t) => s + t.amount, 0),
      approvedCount: approved.length,
      approvedAmount: approved.reduce((s, t) => s + t.amount, 0),
    };
  }, [members, topups]);

  /** สลิปที่ถูกใช้ซ้ำ (slip_key เดียวกัน) — ใช้เตือนก่อนอนุมัติ */
  const duplicateSlips = useMemo(() => {
    const counts = new Map<string, number>();
    for (const t of topups) counts.set(t.slip_key, (counts.get(t.slip_key) ?? 0) + 1);
    return new Set([...counts.entries()].filter(([, n]) => n > 1).map(([k]) => k));
  }, [topups]);

  const shownMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...members]
      .sort((a, b) => (b.wallet_balance ?? 0) - (a.wallet_balance ?? 0))
      .filter((m) => !q || [m.name, m.email, m.phone, m.line_display_name, m.wallet_code].filter(Boolean).some((v) => String(v).toLowerCase().includes(q)));
  }, [members, search]);

  const loadingText = loading ? "กำลังโหลด…" : null;

  return (
    <div className="flex flex-col gap-4">
      {error && <p style={{ color: "#dc2626" }}>{error}</p>}
      {notice && <p style={{ color: C.green }}>{notice}</p>}

      {/* สรุปกระเป๋า — ผูกกับหน้าผู้ใช้ + หน้ากระเป๋าของลูกค้า */}
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Link href="/dashboard/user" className="rounded-lg border p-3" style={{ borderColor: C.line }}>
          <p style={{ color: C.muted, fontSize: 11, fontWeight: 700 }}>ยอดกระเป๋ารวม</p>
          <p style={{ color: C.navy, fontSize: 22, fontWeight: 800, lineHeight: 1.2 }}>{loading ? "—" : baht(stats.balanceTotal)}</p>
          <p style={{ color: C.muted, fontSize: 11 }}>จาก {stats.members} ผู้ใช้ · ดูผู้ใช้ →</p>
        </Link>
        <a href="#topup-requests" className="rounded-lg border p-3" style={{ borderColor: C.line }}>
          <p style={{ color: C.muted, fontSize: 11, fontWeight: 700 }}>รออนุมัติ</p>
          <p style={{ color: "#92400e", fontSize: 22, fontWeight: 800, lineHeight: 1.2 }}>{loading ? "—" : stats.pendingCount}</p>
          <p style={{ color: C.muted, fontSize: 11 }}>{loading ? "กำลังโหลด…" : baht(stats.pendingAmount)}</p>
        </a>
        <div className="rounded-lg border p-3" style={{ borderColor: C.line }}>
          <p style={{ color: C.muted, fontSize: 11, fontWeight: 700 }}>อนุมัติแล้ว</p>
          <p style={{ color: C.green, fontSize: 22, fontWeight: 800, lineHeight: 1.2 }}>{loading ? "—" : stats.approvedCount}</p>
          <p style={{ color: C.muted, fontSize: 11 }}>{loading ? "กำลังโหลด…" : baht(stats.approvedAmount)}</p>
        </div>
        <Link href="/member/profile/wallet" className="rounded-lg border p-3" style={{ borderColor: C.line }}>
          <p style={{ color: C.muted, fontSize: 11, fontWeight: 700 }}>ฝั่งลูกค้า</p>
          <p style={{ color: C.navy, fontSize: 15, fontWeight: 800, lineHeight: 1.4 }}>หน้ากระเป๋า / เติมเงิน</p>
          <p style={{ color: C.muted, fontSize: 11 }}>/member/profile/wallet →</p>
        </Link>
      </div>

      {/* กระเป๋าสมาชิก (ผูกกับผู้ใช้) */}
      <Card
        title={
          <span className="flex items-center gap-2">
            <Wallet className="h-4 w-4" /> กระเป๋าสมาชิก ({members.length})
          </span>
        }
        actions={
          <Btn size="sm" variant="soft" onClick={() => void load(scope)} disabled={loading}>
            <RefreshCw className={"mr-1 h-3 w-3 " + (loading ? "animate-spin" : "")} /> รีเฟรช
          </Btn>
        }
      >
        <div className="mb-3">
          <Input
            aria-label="ค้นหาผู้ใช้ในกระเป๋า"
            placeholder="ค้นหาชื่อ / อีเมล / เบอร์โทร / รหัสกระเป๋า…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {loadingText ? (
          <Empty>{loadingText}</Empty>
        ) : shownMembers.length === 0 ? (
          <Empty>ไม่พบผู้ใช้ที่ตรงกับเงื่อนไข</Empty>
        ) : (
          <Table head={["ผู้ใช้", "ระดับ / ช่องทาง", "ยอดกระเป๋า", "รหัสกระเป๋า", ""]}>
            {shownMembers.map((m) => (
              <tr key={m.id}>
                <Td>
                  <Link href="/dashboard/user" style={{ fontWeight: 700, color: C.navy }}>
                    {m.name ?? m.line_display_name ?? m.email ?? m.id.slice(0, 8)}
                  </Link>
                  <div style={{ color: C.muted, fontSize: 11 }}>{m.email ?? m.phone ?? "—"}</div>
                </Td>
                <Td><UserMeta m={m} /></Td>
                <Td>
                  <span style={{ fontWeight: 800, color: (m.wallet_balance ?? 0) > 0 ? C.green : C.ink }}>
                    {baht(m.wallet_balance ?? 0)}
                  </span>
                </Td>
                <Td><span style={{ color: C.muted, fontSize: 11 }}>{m.wallet_code ?? "—"}</span></Td>
                <Td className="whitespace-nowrap text-right">
                  <Btn size="sm" variant="soft" onClick={() => setAdjust({ user: m, amount: "" })}>ปรับยอด</Btn>
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      {/* คำขอเติมเงิน — ตรวจสลิป/อนุมัติ/ปฏิเสธ (ผูกกับผู้ใช้) */}
      <div id="topup-requests">
        <Card
          title={
            <span className="flex items-center gap-2">
              <Clock className="h-4 w-4" /> คำขอเติมเงิน ({topups.length})
            </span>
          }
          actions={
            <select
              aria-label="ช่วงคำขอเติมเงิน"
              value={scope}
              onChange={(e) => setScope(e.target.value as Scope)}
              className="rounded border px-2 py-1"
              style={{ borderColor: C.line, color: C.ink, fontSize: 12 }}
            >
              <option value="pending">รออนุมัติ</option>
              <option value="recent">ทั้งหมด</option>
            </select>
          }
        >
          {loading ? (
            <Empty>กำลังโหลดคำขอ…</Empty>
          ) : topups.length === 0 ? (
            <Empty>ไม่มีคำขอเติมเงินในสถานะนี้</Empty>
          ) : (
            <Table head={["วันที่", "ลูกค้า", "ยอด", "ตรวจสลิป", "สถานะ", "สลิป", ""]}>
              {topups.map((t) => (
                <tr key={t.id}>
                  <Td>{(t.created_at ?? "").slice(0, 10)}</Td>
                  <Td>
                    <Link href="/dashboard/user" style={{ fontWeight: 700, color: C.navy }}>
                      {t.user_name ?? t.user_id.slice(0, 8)}
                    </Link>
                    <div style={{ color: C.muted, fontSize: 11 }}>{t.user_phone ?? "—"}</div>
                    {duplicateSlips.has(t.slip_key) && <Badge tone="red">สลิปซ้ำ</Badge>}
                  </Td>
                  <Td><b>{t.amount.toLocaleString()} ฿</b></Td>
                  <Td>
                    {t.verify_status === "ok" ? <Badge tone="green">ผ่าน</Badge> : t.verify_status ? <Badge tone="red">{t.verify_status}</Badge> : <Badge tone="soft">-</Badge>}
                  </Td>
                  <Td>
                    <Badge tone={t.status === "approved" ? "green" : t.status === "rejected" ? "red" : "soft"}>{t.status}</Badge>
                  </Td>
                  <Td><Btn size="sm" variant="soft" onClick={() => setSlip(t.slip_key)}>ดูสลิป</Btn></Td>
                  <Td className="whitespace-nowrap text-right">
                    {t.status === "pending" ? (
                      <>
                        <Btn size="sm" onClick={() => void review(t.id, "approve")} disabled={busyId === t.id}>อนุมัติ</Btn>{" "}
                        <Btn size="sm" variant="danger" onClick={() => void review(t.id, "reject")} disabled={busyId === t.id}>ปฏิเสธ</Btn>
                      </>
                    ) : (
                      <span style={{ color: C.muted, fontSize: 11 }}>
                        {t.reviewed_at ? new Date(t.reviewed_at).toLocaleString("th-TH") : "—"}
                      </span>
                    )}
                  </Td>
                </tr>
              ))}
            </Table>
          )}
          <p className="mt-3" style={{ color: C.muted }}>
            อนุมัติแล้วยอดจะเข้ากระเป๋าลูกค้าทันที · เซิร์ฟเวอร์จะปฏิเสธสลิปที่เคยอนุมัติไปแล้ว (กันใช้สลิปซ้ำ)
          </p>
        </Card>
      </div>

      <SlipDialog src={slip} title="สลิปเติมเงิน" onClose={() => setSlip(null)} />

      {/* กล่องปรับยอดกระเป๋า */}
      {adjust && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: "rgba(0,0,0,0.7)" }}
          onClick={() => setAdjust(null)}
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-4" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex items-center justify-between">
              <span style={{ fontSize: 15, fontWeight: 800, color: C.navy }}>ปรับยอดกระเป๋า</span>
              <button type="button" onClick={() => setAdjust(null)} aria-label="ปิด" style={{ color: C.muted }}>✕</button>
            </div>
            <p style={{ color: C.muted }}>
              {adjust.user.name ?? adjust.user.email ?? "ผู้ใช้"} · ยอดปัจจุบัน {baht(adjust.user.wallet_balance ?? 0)}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {[100, 300, 500, 1000].map((v) => (
                <Btn key={v} size="sm" variant="soft" onClick={() => setAdjust({ ...adjust, amount: String(v) })}>+{v}</Btn>
              ))}
            </div>
            <div className="mt-3">
              <Field label="จำนวนเงิน (บวก = เพิ่ม · ลบ = ลด)">
                <Input
                  aria-label="จำนวนเงินที่ปรับ"
                  type="number"
                  value={adjust.amount}
                  onChange={(e) => setAdjust({ ...adjust, amount: e.target.value })}
                  placeholder="100"
                />
              </Field>
            </div>
            <div className="mt-3 flex gap-2">
              <Btn onClick={() => void submitAdjust()} disabled={busyId === adjust.user.id}>บันทึก</Btn>
              <Btn variant="ghost" onClick={() => setAdjust(null)}>ยกเลิก</Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

