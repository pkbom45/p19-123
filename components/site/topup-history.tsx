"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { apiUrl } from "@/lib/api";

interface Topup {
  id: string;
  amount: number;
  status: string;
  verify_status: string | null;
  created_at: string;
}

const STATUS_LABEL: Record<string, { text: string; className: string }> = {
  pending: { text: "รอตรวจสอบ", className: "bg-amber-100 text-amber-700" },
  approved: { text: "อนุมัติแล้ว", className: "bg-[var(--blue-light)] text-[var(--navy)]" },
  rejected: { text: "ไม่อนุมัติ", className: "bg-rose-100 text-rose-700" },
};

/** ประวัติการเติมเงิน + ยอดคงเหลือ จาก /api/wallet/topups */
export function TopupHistory() {
  const [rows, setRows] = useState<Topup[]>([]);
  const [balance, setBalance] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await fetch(apiUrl("/api/wallet/topups"), { cache: "no-store" });
      const d = (res.ok ? await res.json() : { topups: [] }) as { topups?: Topup[]; walletBalance?: number };
      setRows(d.topups ?? []);
      setBalance(d.walletBalance ?? null);
    } catch {
      // เงียบไว้ — หน้าแสดงสถานะว่างแทน
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  /** หลังส่งคำขอเติมเงิน (TopupRequest) → โหลดยอดคงเหลือ/ประวัติใหม่ทันที */
  useEffect(() => {
    const handler = () => { void load(); };
    window.addEventListener("topup:submitted", handler);
    return () => window.removeEventListener("topup:submitted", handler);
  }, [load]);

  if (loading) {
    return (
      <div className="flex justify-center py-14">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--navy)]" />
      </div>
    );
  }

  return (
    <section className="mt-4">
      <div className="flex items-center justify-between rounded-2xl border border-[var(--blue)] bg-[var(--blue-light)] px-5 py-4">
        <span className="text-sm text-[var(--navy)]">ยอดเงินคงเหลือ</span>
        <span className="text-xl font-bold text-[var(--navy)]">{(balance ?? 0).toLocaleString("th-TH")} บาท</span>
      </div>

      {rows.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-dashed border-[var(--line)] py-10 text-center text-sm text-[var(--muted)]">
          ยังไม่มีประวัติการเติมเงิน
        </p>
      ) : (
        <ul className="mt-4 space-y-2">
          {rows.map((t) => {
            const badge = STATUS_LABEL[t.status] ?? { text: t.status, className: "bg-[var(--blue-light)] text-[var(--muted)]" };
            return (
              <li key={t.id} className="flex items-center justify-between rounded-xl border border-[var(--line)] bg-white px-5 py-3">
                <div>
                  <p className="text-sm font-medium text-[var(--ink)]">{(t.amount ?? 0).toLocaleString("th-TH")} บาท</p>
                  <p className="text-xs text-[var(--muted)]">{new Date(t.created_at).toLocaleString("th-TH")}</p>
                </div>
                <span className={"rounded-full px-2.5 py-1 text-xs font-medium " + badge.className}>{badge.text}</span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
