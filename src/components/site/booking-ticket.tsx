"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { QrCode, MapPin, CalendarDays, Clock, User, Eye, Link2, Download, Loader2, Check, X } from "lucide-react";
import { generateBookingQR } from "@/components/qrcode";
import { formatThaiDateWithDay } from "@/lib/thai-date";
import { absoluteUrl } from "@/lib/api";
import { toPng } from "html-to-image";

/** แถวการจองของ p19-123 (จาก GET /api/state → bookings) */
export interface MemberBooking {
  id: string;
  name: string;
  phone: string;
  date: string;
  court: number;
  hours: number[];
  subtotal: number;
  discount: number;
  total: number;
  status: string;
}

const STATUS: Record<string, { label: string; bg: string; color: string }> = {
  pending: { label: "รอชำระ", bg: "#fef3c7", color: "#92400e" },
  review: { label: "รอตรวจสลิป", bg: "#dbeafe", color: "#1e40af" },
  confirmed: { label: "ยืนยันแล้ว", bg: "#d1fae5", color: "#065f46" },
  cancelled: { label: "ยกเลิก", bg: "#fee2e2", color: "#991b1b" },
};

const pad = (n: number) => String(n).padStart(2, "0");

/** การ์ดตั๋ว (visual) — ใช้ทั้งใบจริงและใน popup */
function TicketCard({ booking, qr }: { booking: MemberBooking; qr: string | null }) {
  const code = booking.id.slice(0, 8).toUpperCase();
  const start = booking.hours.length ? booking.hours[0] : 0;
  const end = booking.hours.length ? booking.hours[booking.hours.length - 1] + 1 : 0;
  const st = STATUS[booking.status] ?? { label: booking.status, bg: "#e5e7eb", color: "#374151" };

  return (
    <div className="overflow-hidden rounded-2xl border bg-white shadow-sm" style={{ borderColor: "var(--line)" }}>
      <div className="flex items-center justify-between px-4 py-2.5" style={{ background: "var(--navy)" }}>
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold" style={{ color: "#fff" }}>
          <MapPin size={15} /> สนาม {booking.court}
        </span>
        <span className="rounded-full px-2 py-0.5 text-[11px] font-bold" style={{ background: "#fff", color: "var(--navy)" }}>
          #{code}
        </span>
      </div>

      <div className="flex gap-4 p-4">
        <div className="min-w-0 flex-1 space-y-1.5 text-sm" style={{ color: "var(--ink)" }}>
          <p className="flex items-center gap-1.5">
            <CalendarDays size={15} style={{ color: "var(--muted)" }} /> {formatThaiDateWithDay(booking.date)}
          </p>
          <p className="flex items-center gap-1.5">
            <Clock size={15} style={{ color: "var(--muted)" }} /> {pad(start)}:00 – {pad(end)}:00 น. · {booking.hours.length} ชม.
          </p>
          <p className="flex items-center gap-1.5">
            <User size={15} style={{ color: "var(--muted)" }} /> {booking.name} · {booking.phone}
          </p>
          <p className="pt-1 text-base font-bold" style={{ color: "var(--navy)" }}>฿{booking.total.toLocaleString("th-TH")}</p>
          <span className="inline-block rounded-full px-2 py-0.5 text-[11px] font-bold" style={{ background: st.bg, color: st.color }}>
            {st.label}
          </span>
        </div>

        <div className="flex flex-col items-center justify-center">
          {qr ? (
            <img src={qr} alt="QR ตั๋ว" className="h-24 w-24 rounded" />
          ) : (
            <div className="flex h-24 w-24 items-center justify-center rounded" style={{ background: "var(--blue-light)" }}>
              <QrCode className="h-6 w-6" style={{ color: "var(--muted)" }} />
            </div>
          )}
          <span className="mt-1 text-[10px]" style={{ color: "var(--muted)" }}>สแกนยืนยัน</span>
        </div>
      </div>
    </div>
  );
}

/** ปุ่มไอคอนเล็ก ๆ (ดู / คัดลอกลิงก์ / ดาวน์โหลด) */
function IconBtn({
  onClick,
  label,
  disabled,
  primary,
  children,
}: {
  onClick: () => void;
  label: string;
  disabled?: boolean;
  primary?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      style={
        primary
          ? { background: "var(--navy)", color: "#fff", border: "1px solid var(--navy)" }
          : { background: "#fff", color: "var(--navy)", border: "1px solid var(--line)" }
      }
      className="flex h-8 w-8 items-center justify-center rounded-lg transition-opacity hover:opacity-80 disabled:opacity-50"
    >
      {children}
    </button>
  );
}

/** ตั๋วการจอง 1 ใบ — ธีม p19-123 + ปุ่ม ดู / คัดลอกลิงก์ / ดาวน์โหลด PNG */
export function BookingTicket({ booking }: { booking: MemberBooking }) {
  const [qr, setQr] = useState<string | null>(null);
  const [viewOpen, setViewOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const code = booking.id.slice(0, 8).toUpperCase();
  const start = booking.hours.length ? booking.hours[0] : 0;
  const end = booking.hours.length ? booking.hours[booking.hours.length - 1] + 1 : 0;

  useEffect(() => {
    let cancelled = false;
    const payload = [
      "123 Pickleball Court",
      `รหัส: ${code}`,
      `วันที่: ${booking.date}`,
      `สนาม: ${booking.court}`,
      `เวลา: ${pad(start)}:00-${pad(end)}:00`,
      `ยอด: ${booking.total}`,
    ].join("\n");
    generateBookingQR(payload)
      .then((d) => { if (!cancelled) setQr(d); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [code, booking.date, booking.court, booking.total, start, end]);

  const handleDownload = async () => {
    if (!cardRef.current || downloading) return;
    setDownloading(true);
    try {
      const dataUrl = await toPng(cardRef.current, { cacheBust: true, pixelRatio: 2, backgroundColor: "#ffffff" });
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `ticket-${code}.png`;
      a.click();
    } catch {
      /* ข้าม */
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(absoluteUrl("/member/ticket"));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard ปิด */
    }
  };

  return (
    <div>
      <div ref={cardRef}>
        <TicketCard booking={booking} qr={qr} />
      </div>

      <div className="mt-2 flex items-center justify-end gap-1.5">
        <span className="mr-auto text-[10px]" style={{ color: "var(--muted)" }}>{copied ? "คัดลอกลิงก์แล้ว" : ""}</span>
        <IconBtn onClick={() => setViewOpen(true)} label="ดูตั๋ว">
          <Eye className="h-4 w-4" />
        </IconBtn>
        <IconBtn onClick={handleCopyLink} label="คัดลอกลิงก์ตั๋ว">
          {copied ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
        </IconBtn>
        <IconBtn onClick={handleDownload} label="ดาวน์โหลดตั๋ว" disabled={downloading} primary>
          {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
        </IconBtn>
      </div>

      {viewOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: "rgba(0,0,0,0.5)" }}
          onClick={() => setViewOpen(false)}
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-base font-bold" style={{ color: "var(--navy)" }}>ตั๋ว #{code}</h3>
              <button type="button" onClick={() => setViewOpen(false)} aria-label="ปิด" style={{ color: "var(--muted)" }}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <TicketCard booking={booking} qr={qr} />
          </div>
        </div>
      )}
    </div>
  );
}
