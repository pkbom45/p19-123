"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, Ticket } from "lucide-react";
import { apiUrl } from "@/lib/api";
import { bangkokDate } from "@/lib/booking";
import { BookingTicket, type MemberBooking } from "@/components/site/booking-ticket";

/**
 * ตั๋วการจองของสมาชิก — ดึงจาก GET /api/state
 * (ตาราง `bookings` เดียวกับที่ /book และ /dashboard ใช้ → ข้อมูลตรงกัน)
 */
export function MemberBookings() {
  const [rows, setRows] = useState<MemberBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch(apiUrl("/api/state"), { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d) => {
        if (cancelled) return;
        setRows(Array.isArray(d?.bookings) ? (d.bookings as MemberBooking[]) : []);
      })
      .catch(() => { if (!cancelled) setError("โหลดตั๋วการจองไม่สำเร็จ กรุณารีเฟรชหน้า"); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const { current, past } = useMemo(() => {
    const today = bangkokDate();
    const cur: MemberBooking[] = [];
    const pst: MemberBooking[] = [];
    for (const b of rows) (b.date >= today ? cur : pst).push(b);
    cur.sort((a, b) => (a.date + String(a.hours[0])).localeCompare(b.date + String(b.hours[0])));
    pst.sort((a, b) => (b.date + String(b.hours[0])).localeCompare(a.date + String(a.hours[0])));
    return { current: cur, past: pst };
  }, [rows]);

  return (
    <section className="mt-6">
      <h2 className="mb-3 text-base font-bold" style={{ color: "var(--navy)" }}>ตั๋วการจองของฉัน</h2>

      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="h-7 w-7 animate-spin" style={{ color: "var(--navy)" }} />
        </div>
      ) : error ? (
        <p className="rounded-xl border bg-white py-8 text-center text-sm" style={{ borderColor: "var(--line)", color: "var(--muted)" }}>{error}</p>
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-white/60 py-12 text-center" style={{ borderColor: "var(--line)" }}>
          <Ticket className="mx-auto mb-3 h-9 w-9" style={{ color: "var(--muted)" }} />
          <p className="text-sm" style={{ color: "var(--muted)" }}>
            ยังไม่มีการจอง — <a href={apiUrl("/book")} className="font-medium underline" style={{ color: "var(--navy)" }}>จองสนาม</a>
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {current.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-semibold" style={{ color: "var(--muted)" }}>กำลังจะถึง ({current.length})</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {current.map((b) => <BookingTicket key={b.id} booking={b} />)}
              </div>
            </div>
          )}
          {past.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-semibold" style={{ color: "var(--muted)" }}>ผ่านไปแล้ว ({past.length})</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {past.map((b) => <BookingTicket key={b.id} booking={b} />)}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
