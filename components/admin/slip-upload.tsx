"use client";

import { useEffect, useMemo, useState } from "react";
import { api, Badge, Btn, Card, Empty, Input, Stat, Table, Td } from "./ui";
import { SlipDialog } from "./slip-dialog";

type Slip = {
  id: string; name: string; phone: string; date: string; court: number;
  total: number; status: string; slipName: string | null; createdAt: string;
};

/** หมวด admin → สลิป: ตรวจ / ยืนยันชำระ / ยกเลิก การจองที่มีสลิปแนบ */
export function SlipUploadPanel() {
  const [rows, setRows] = useState<Slip[]>([]);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [slip, setSlip] = useState<string | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function load() {
    try { setRows((await api<{ slips: Slip[] }>("slips")).slips); setError(""); }
    catch (e) { setError((e as Error).message); }
  }
  useEffect(() => { void load(); }, []);

  const stats = useMemo(() => ({
    total: rows.length,
    pending: rows.filter((r) => r.status === "pending").length,
    review: rows.filter((r) => r.status === "review").length,
    confirmed: rows.filter((r) => r.status === "confirmed").length,
  }), [rows]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return rows
      .filter((r) => (statusFilter === "all" ? true : r.status === statusFilter))
      .filter((r) => !s ||
        r.name.toLowerCase().includes(s) ||
        r.phone.toLowerCase().includes(s) ||
        (r.slipName || "").toLowerCase().includes(s));
  }, [rows, q, statusFilter]);

  async function setStatus(id: string, status: string) {
    setBusy(id); setError("");
    try {
      await api(`bookings/${id}`, { method: "POST", body: JSON.stringify({ status }) });
      await load();
    } catch (e) { setError((e as Error).message); } finally { setBusy(""); }
  }

  return (
    <div className="flex flex-col gap-4">
      {error && <p className="text-xs" style={{ color: "#dc2626" }}>{error}</p>}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="สลิปทั้งหมด" value={stats.total} />
        <Stat label="รอชำระ" value={stats.pending} />
        <Stat label="ตรวจสลิป" value={stats.review} />
        <Stat label="ยืนยันแล้ว" value={stats.confirmed} />
      </div>

      <Card title={`สลิปการชำระเงิน (${filtered.length})`} actions={
        <div className="flex flex-wrap items-center gap-2">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหา ชื่อ / เบอร์ / ไฟล์" className="h-8 w-44" />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
            className="h-8 rounded-lg border px-2 text-xs" style={{ borderColor: "var(--line)" }}>
            <option value="all">ทุกสถานะ</option>
            <option value="pending">รอชำระ</option>
            <option value="review">ตรวจสลิป</option>
            <option value="confirmed">ยืนยันแล้ว</option>
            <option value="cancelled">ยกเลิก</option>
          </select>
        </div>
      }>
        {filtered.length === 0 ? <Empty>ยังไม่มีสลิป / ไม่พบรายการ</Empty> : (
          <Table head={["วันที่", "ลูกค้า", "สนาม", "ยอด", "ไฟล์", "สถานะ", "จัดการ"]}>
            {filtered.map((r) => (
              <tr key={r.id}>
                <Td>{r.date}</Td>
                <Td>{r.name}<br /><span style={{ color: "var(--muted)" }}>{r.phone}</span></Td>
                <Td>{r.court}</Td>
                <Td>{r.total.toLocaleString()}฿</Td>
                <Td>{r.slipName || "—"}</Td>
                <Td>
                  <Badge tone={r.status === "cancelled" ? "red" : r.status === "confirmed" ? "green" : "soft"}>{r.status}</Badge>
                </Td>
                <Td className="whitespace-nowrap text-right">
                  <Btn variant="soft" onClick={() => setSlip(`/api/slip/${r.id}`)}>ดูสลิป</Btn>{" "}
                  {r.status !== "confirmed" && r.status !== "cancelled" && (
                    <><Btn onClick={() => setStatus(r.id, "review")} disabled={busy === r.id}>ยืนยัน</Btn>{" "}</>
                  )}
                  {r.status !== "cancelled" && (
                    <Btn variant="danger" onClick={() => setStatus(r.id, "cancelled")} disabled={busy === r.id}>ยกเลิก</Btn>
                  )}
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <SlipDialog src={slip} title="สลิปการชำระเงิน" onClose={() => setSlip(null)} />
    </div>
  );
}
