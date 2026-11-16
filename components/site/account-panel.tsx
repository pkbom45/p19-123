"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { apiUrl } from "@/lib/api";

interface SessionInfo {
  authenticated: boolean;
  userId?: string;
  name?: string;
  email?: string;
  walletBalance?: number;
  level?: string;
}

/** การ์ดข้อมูลบัญชีที่ดึงจาก /api/wallet/session */
export function AccountPanel({ detailed = false }: { detailed?: boolean }) {
  const [info, setInfo] = useState<SessionInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch(apiUrl("/api/wallet/session"), { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: SessionInfo | null) => { if (!cancelled) setInfo(d); })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-14">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--navy)]" />
      </div>
    );
  }

  if (!info?.authenticated) {
    return <p className="py-10 text-center text-sm text-[var(--muted)]">ไม่พบข้อมูลบัญชี กรุณาเข้าสู่ระบบใหม่</p>;
  }

  const rows: { label: string; value: string }[] = [
    { label: "ชื่อ", value: info.name || "-" },
    { label: "อีเมล", value: info.email || "-" },
    { label: "ระดับสมาชิก", value: info.level || "-" },
    { label: "ยอดเงินคงเหลือ", value: `${(info.walletBalance ?? 0).toLocaleString("th-TH")} บาท` },
  ];
  if (detailed) rows.push({ label: "รหัสผู้ใช้", value: info.userId || "-" });

  return (
    <div className="mt-4 overflow-hidden rounded-2xl border border-[var(--line)] bg-white shadow-sm">
      <dl className="divide-y divide-[var(--line)]">
        {rows.map(({ label, value }) => (
          <div key={label} className="flex items-center justify-between gap-4 px-5 py-4">
            <dt className="text-sm text-[var(--muted)]">{label}</dt>
            <dd className="text-right text-sm font-medium text-[var(--ink)]">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
