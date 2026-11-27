"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, Ticket } from "lucide-react";
import { api, Btn, C, Card, Empty } from "./ui";
import { absoluteUrl } from "@/lib/api";
import { BookingTicketCard } from "./booking-ticket";
import { getTicketCode, hoursToRange, type TicketBooking } from "@/lib/ticket";

interface BookingRow {
  id: string;
  name: string;
  phone: string;
  date: string;
  court: number;
  hours: number[];
  total: number;
  status: string;
  slipName?: string | null;
  createdAt?: string;
}

interface Court {
  id: string;
  name: string;
}

type FilterKey = "all" | "pending" | "review" | "cancelled";

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "ทั้งหมด" },
  { key: "pending", label: "รอยืนยันสลิป" },
  { key: "review", label: "ยืนยันแล้ว" },
  { key: "cancelled", label: "ยกเลิก" },
];

/**
 * ตั๋วการจอง (/dashboard/booking-ticket) — ย้ายระบบตั๋วจาก p19-arena (3001) มาอยู่ในเมนูนี้
 *  - 1 แถวในตาราง bookings = 1 ตั๋ว (ชั่วโมงที่จองอยู่ในคอลัมน์ hours เป็น array อยู่แล้ว)
 *  - ใช้ข้อมูลจาก /api/admin/bookings + /api/admin/courts (ไม่ต้องแก้ schema)
 */
export function BookingTicketsPanel() {
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [courts, setCourts] = useState<Court[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [b, c] = await Promise.all([
        api<{ bookings: BookingRow[] }>("bookings"),
        api<{ items: Court[] }>("courts"),
      ]);
      setBookings(b.bookings);
      setCourts(c.items);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  /** ชื่อสนามจากตาราง courts (bookings.court เป็นเลข 1–4 · courts.id = "court-N") */
  const courtName = useCallback(
    (court: number) => courts.find((c) => c.id === `court-${court}`)?.name ?? `สนาม ${court}`,
    [courts],
  );

  const tickets: TicketBooking[] = useMemo(
    () =>
      [...bookings]
        .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))
        .map((b) => {
          const range = hoursToRange(b.hours ?? []);
          return {
            id: b.id,
            code: getTicketCode(b.id),
            bookingDate: b.date,
            status: b.status,
            playerName: b.name,
            playerPhone: b.phone,
            courtName: courtName(b.court),
            ...range,
            total: b.total,
          };
        }),
    [bookings, courtName],
  );

  const counts = useMemo(
    () => ({
      all: tickets.length,
      pending: tickets.filter((t) => t.status === "pending").length,
      review: tickets.filter((t) => t.status === "review").length,
      cancelled: tickets.filter((t) => t.status === "cancelled").length,
    }),
    [tickets],
  );

  const shown = filter === "all" ? tickets : tickets.filter((t) => t.status === filter);

  /** เปลี่ยนสถานะการจอง (POST /api/admin/bookings/:id { status }) */
  async function setStatus(ticket: TicketBooking, status: string, message: string) {
    setError("");
    setNotice("");
    try {
      await api(`bookings/${ticket.id}`, { method: "POST", body: JSON.stringify({ status }) });
      setNotice(`${message} — ตั๋ว #${ticket.code}`);
      await load(true);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  /** คัดลอกลิงก์หน้าตั๋วออนไลน์ (/ticket/<id>) ให้ลูกค้าเปิดดู/บันทึกภาพเอง */
  async function copyLink(ticket: TicketBooking) {
    const url = absoluteUrl(`/ticket/${ticket.id}`);
    try {
      await navigator.clipboard.writeText(url);
      setError("");
      setNotice(`คัดลอกลิงก์ตั๋ว #${ticket.code} แล้ว: ${url}`);
    } catch {
      setError("คัดลอกลิงก์ไม่สำเร็จ — เบราว์เซอร์บล็อก clipboard");
    }
  }

  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <Ticket className="h-4 w-4" /> ตั๋วการจอง ({tickets.length})
        </span>
      }
      actions={
        <Btn size="sm" variant="soft" onClick={() => void load()} disabled={loading}>
          <RefreshCw className={"mr-1 h-3 w-3 " + (loading ? "animate-spin" : "")} /> รีเฟรช
        </Btn>
      }
    >
      <div className="mb-3 flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            aria-pressed={filter === f.key}
            className="rounded-full px-3 py-1"
            style={
              filter === f.key
                ? { background: C.navy, color: "#fff", fontSize: 12, fontWeight: 700 }
                : { background: C.blueLight, color: C.navy, fontSize: 12, fontWeight: 700 }
            }
          >
            {f.label} ({counts[f.key]})
          </button>
        ))}
      </div>

      {error && <p className="mb-2" style={{ color: "#dc2626" }}>{error}</p>}
      {notice && <p className="mb-2" style={{ color: C.green }}>{notice}</p>}

      {loading ? (
        <Empty>กำลังโหลดตั๋วการจอง…</Empty>
      ) : shown.length === 0 ? (
        <Empty>ยังไม่มีตั๋วการจองในสถานะนี้</Empty>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((t) => (
            <BookingTicketCard
              key={t.id}
              ticket={t}
              ticketHref={`/ticket/${t.id}`}
              onCopyLink={() => void copyLink(t)}
              onConfirm={() => void setStatus(t, "review", "ยืนยันสลิปแล้ว")}
              onCancel={() => {
                if (window.confirm(`ยกเลิกตั๋ว #${t.code} (${t.playerName}) ?`)) {
                  void setStatus(t, "cancelled", "ยกเลิกตั๋วแล้ว");
                }
              }}
            />
          ))}
        </div>
      )}

      <p className="mt-3" style={{ color: C.muted }}>
        ตัวเลขบนตั๋ว = รหัส 8 หลักที่คำนวณจาก id (คงที่ทุกครั้ง) · ปุ่มคัดลอกลิงก์ให้ลูกค้าเปิดหน้าตั๋วออนไลน์ /ticket/&lt;id&gt; ·
        ดาวน์โหลดเป็น PNG เพื่อส่งให้ลูกค้าหรือพิมพ์ที่เคาน์เตอร์
      </p>
    </Card>
  );
}
