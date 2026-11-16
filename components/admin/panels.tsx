"use client";

import { useEffect, useState } from "react";
import { api, Badge, Btn, C, Card, Empty, Field, Input, Stat, Table, Td } from "./ui";
import { SlipDialog } from "./slip-dialog";

type Overview = {
  totals: { bookings: number; courts: number; priceRules: number; timeSlots: number; equipment: number };
  status: Record<string, number>;
  today: { date: string; count: number; revenue: number };
  recent: { id: string; date: string; court: number; name: string; total: number }[];
};
type Booking = { id: string; date: string; court: number; hours: number[]; name: string; phone: string; total: number; status: string; slipName?: string | null };
type Slip = { id: string; date: string; name: string; slipName: string | null; total: number; status: string };

export function OverviewPanel() {
  const [d, setD] = useState<Overview | null>(null);
  useEffect(() => { api<Overview>("overview").then(setD).catch(() => {}); }, []);
  if (!d) return <Empty>กำลังโหลด…</Empty>;
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        <Stat label="การจองทั้งหมด" value={d.totals.bookings} />
        <Stat label="สนาม" value={d.totals.courts} />
        <Stat label="กฎราคา" value={d.totals.priceRules} />
        <Stat label="ช่วงเวลา" value={d.totals.timeSlots} />
        <Stat label="อุปกรณ์เช่า" value={d.totals.equipment} />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="วันนี้"><Stat label={d.today.date} value={d.today.count} hint={`รายได้ ${d.today.revenue.toLocaleString()} บาท`} /></Card>
        <Card title="สถานะ">
          <div className="flex flex-wrap gap-2">
            <Badge tone="soft">รอชำระ {d.status.pending ?? 0}</Badge>
            <Badge tone="green">ตรวจสลิป {d.status.review ?? 0}</Badge>
            <Badge tone="red">ยกเลิก {d.status.cancelled ?? 0}</Badge>
          </div>
        </Card>
        <Card title="การจองล่าสุด">
          {d.recent.length === 0 ? <Empty>ยังไม่มีการจอง</Empty> : (
            <ul className="flex flex-col gap-1 text-xs" style={{ color: C.ink }}>
              {d.recent.map((b) => <li key={b.id}>{b.date} · สนาม {b.court} · {b.name} · {b.total}฿</li>)}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

export function BookingsPanel() {
  const [rows, setRows] = useState<Booking[]>([]);
  const [error, setError] = useState("");
  const [slip, setSlip] = useState<string | null>(null);
  async function load() { try { setRows((await api<{ bookings: Booking[] }>("bookings")).bookings); setError(""); } catch (e) { setError((e as Error).message); } }
  useEffect(() => { void load(); }, []);
  async function setStatus(id: string, status: string) { try { await api(`bookings/${id}`, { method: "POST", body: JSON.stringify({ status }) }); await load(); } catch (e) { setError((e as Error).message); } }
  return (
    <Card title={`การจอง (${rows.length})`}>
      {error && <p className="mb-2 text-xs" style={{ color: "#dc2626" }}>{error}</p>}
      {rows.length === 0 ? <Empty>ยังไม่มีการจอง</Empty> : (
        <Table head={["วันที่", "สนาม", "ชั่วโมง", "ลูกค้า", "ยอด", "สถานะ", ""]}>
          {rows.map((b) => (
            <tr key={b.id}>
              <Td>{b.date}</Td><Td>{b.court}</Td><Td>{(b.hours || []).join(",")}</Td>
              <Td>{b.name}<br /><span style={{ color: C.muted }}>{b.phone}</span></Td>
              <Td>{b.total}฿</Td>
              <Td><Badge tone={b.status === "cancelled" ? "red" : b.status === "review" ? "green" : "soft"}>{b.status}</Badge></Td>
              <Td className="whitespace-nowrap text-right">
                {b.slipName && <><Btn variant="ghost" onClick={() => setSlip(`/api/slip/${b.id}`)}>สลิป</Btn>{" "}</>}
                <Btn variant="soft" onClick={() => setStatus(b.id, "review")}>ยืนยันสลิป</Btn>{" "}
                <Btn variant="danger" onClick={() => setStatus(b.id, "cancelled")}>ยกเลิก</Btn>
              </Td>
            </tr>
          ))}
        </Table>
      )}
      <SlipDialog src={slip} title="สลิปการจอง" onClose={() => setSlip(null)} />
    </Card>
  );
}

export function SlipsPanel() {
  const [rows, setRows] = useState<Slip[]>([]);
  const [slip, setSlip] = useState<string | null>(null);
  useEffect(() => { api<{ slips: Slip[] }>("slips").then((d) => setRows(d.slips)).catch(() => {}); }, []);
  return (
    <Card title={`สลิปที่อัปโหลด (${rows.length})`}>
      {rows.length === 0 ? <Empty>ยังไม่มีสลิป</Empty> : (
        <Table head={["วันที่", "ลูกค้า", "ไฟล์", "ยอด", "สถานะ", "ดู"]}>
          {rows.map((b) => (
            <tr key={b.id}>
              <Td>{b.date}</Td><Td>{b.name}</Td><Td>{b.slipName}</Td><Td>{b.total}฿</Td>
              <Td><Badge tone="green">{b.status}</Badge></Td>
              <Td><Btn variant="soft" onClick={() => setSlip(`/api/slip/${b.id}`)}>ดูสลิป</Btn></Td>
            </tr>
          ))}
        </Table>
      )}
      <SlipDialog src={slip} title="สลิป" onClose={() => setSlip(null)} />
    </Card>
  );
}

export function SettingsPanel() {
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [keys, setKeys] = useState<string[]>([]);
  const [saved, setSaved] = useState("");
  useEffect(() => { api<{ settings: Record<string, string> }>("settings").then((d) => { setDraft(d.settings); setKeys(Object.keys(d.settings)); }).catch(() => {}); }, []);
  const allKeys = Array.from(new Set([...keys, "arena_name", "arena_phone", "arena_address"]));
  async function save() {
    const body: Record<string, string> = {};
    for (const k of allKeys) body[k] = draft[k] ?? "";
    await api("settings", { method: "POST", body: JSON.stringify(body) });
    setSaved("บันทึกแล้ว");
    setTimeout(() => setSaved(""), 2000);
  }
  return (
    <Card title="ตั้งค่า" actions={saved ? <Badge tone="green">{saved}</Badge> : undefined}>
      <div className="grid gap-3 md:grid-cols-2">
        {allKeys.map((k) => (
          <Field key={k} label={k}>
            <Input value={draft[k] ?? ""} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} />
          </Field>
        ))}
      </div>
      <div className="mt-4"><Btn onClick={save}>บันทึกการตั้งค่า</Btn></div>
    </Card>
  );
}
