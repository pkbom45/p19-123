"use client";

import { useCallback, useEffect, useState } from "react";
import { api, Badge, Btn, C, Card, Empty, Table, Td } from "./ui";
import { SlipDialog } from "./slip-dialog";

type Member = { id: string; name: string | null; email: string | null; phone: string | null; wallet_balance: number; level: string; google_name: string | null; line_display_name: string | null };
type Topup = { id: string; user_id: string; amount: number; slip_name: string; slip_key: string; status: string; verify_status: string | null; verify_amount: number | null; user_name: string | null; user_phone: string | null; created_at: string };

export function MembersPanel() {
  const [rows, setRows] = useState<Member[]>([]);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try { setRows((await api<{ members: Member[] }>("members")).members); setError(""); }
    catch (e) { setError((e as Error).message); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function setLevel(id: string, level: string) { try { await api(`members/${id}`, { method: "POST", body: JSON.stringify({ level }) }); await load(); } catch (e) { setError((e as Error).message); } }
  async function adjust(id: string) {
    const v = prompt("ปรับยอดกระเป๋า (บาท) เช่น 100 หรือ -50", "100");
    if (!v) return;
    try { await api(`members/${id}/wallet`, { method: "POST", body: JSON.stringify({ delta: Number(v) }) }); await load(); } catch (e) { setError((e as Error).message); }
  }

  return (
    <Card title={`สมาชิก (${rows.length})`}>
      {error && <p className="mb-2 text-xs" style={{ color: "#dc2626" }}>{error}</p>}
      {rows.length === 0 ? <Empty>ยังไม่มีสมาชิก</Empty> : (
        <Table head={["ชื่อ", "ช่องทาง", "ติดต่อ", "กระเป๋า", "ระดับ", ""]}>
          {rows.map((m) => (
            <tr key={m.id}>
              <Td>{m.google_name ?? m.line_display_name ?? m.name ?? "-"}</Td>
              <Td>{[m.google_name && "Google", m.line_display_name && "LINE"].filter(Boolean).join(", ") || "-"}</Td>
              <Td>{m.email ?? m.phone ?? "-"}</Td>
              <Td>{m.wallet_balance.toLocaleString()}฿</Td>
              <Td>
                <select value={m.level} onChange={(e) => setLevel(m.id, e.target.value)} className="rounded border px-2 py-1 text-xs" style={{ borderColor: C.line }}>
                  <option value="user">user</option><option value="admin">admin</option><option value="super_admin">super_admin</option>
                </select>
              </Td>
              <Td className="whitespace-nowrap text-right"><Btn variant="soft" onClick={() => adjust(m.id)}>ปรับกระเป๋า</Btn></Td>
            </tr>
          ))}
        </Table>
      )}
    </Card>
  );
}

export function TopupsPanel() {
  const [rows, setRows] = useState<Topup[]>([]);
  const [scope, setScope] = useState("pending");
  const [slip, setSlip] = useState<string | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try { setRows((await api<{ topups: Topup[] }>(`topups?scope=${scope}`)).topups); setError(""); }
    catch (e) { setError((e as Error).message); }
  }, [scope]);
  useEffect(() => { void load(); }, [load]);

  async function review(id: string, action: string) { try { await api(`topups/${id}`, { method: "POST", body: JSON.stringify({ action }) }); await load(); } catch (e) { setError((e as Error).message); } }

  return (
    <Card
      title={`คำขอเติมเงิน (${rows.length})`}
      actions={
        <select value={scope} onChange={(e) => setScope(e.target.value)} className="rounded border px-2 py-1 text-xs" style={{ borderColor: C.line }}>
          <option value="pending">รออนุมัติ</option><option value="recent">ทั้งหมด</option>
        </select>
      }
    >
      {error && <p className="mb-2 text-xs" style={{ color: "#dc2626" }}>{error}</p>}
      {rows.length === 0 ? <Empty>ไม่มีรายการ</Empty> : (
        <Table head={["วันที่", "ลูกค้า", "ยอด", "ตรวจสลิป", "สถานะ", "สลิป", ""]}>
          {rows.map((t) => (
            <tr key={t.id}>
              <Td>{t.created_at.slice(0, 10)}</Td>
              <Td>{t.user_name ?? t.user_id}<br /><span style={{ color: C.muted }}>{t.user_phone ?? ""}</span></Td>
              <Td>{t.amount.toLocaleString()}฿</Td>
              <Td>{t.verify_status === "ok" ? <Badge tone="green">ผ่าน</Badge> : t.verify_status ? <Badge tone="red">{t.verify_status}</Badge> : <Badge tone="soft">-</Badge>}</Td>
              <Td><Badge tone={t.status === "approved" ? "green" : t.status === "rejected" ? "red" : "soft"}>{t.status}</Badge></Td>
              <Td><Btn variant="soft" onClick={() => setSlip(t.slip_key)}>ดูสลิป</Btn></Td>
              <Td className="whitespace-nowrap text-right">
                {t.status === "pending" && (
                  <>
                    <Btn variant="soft" onClick={() => review(t.id, "approve")}>อนุมัติ</Btn>{" "}
                    <Btn variant="danger" onClick={() => review(t.id, "reject")}>ปฏิเสธ</Btn>
                  </>
                )}
              </Td>
            </tr>
          ))}
        </Table>
      )}
      <SlipDialog src={slip} title="สลิปเติมเงิน" onClose={() => setSlip(null)} />
    </Card>
  );
}
