"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { toPng } from "html-to-image";
import { CalendarDays, Clock, Download, ExternalLink, Eye, Link2, Loader2, MapPin, Phone, User } from "lucide-react";
import { generateBookingQR } from "@/components/qrcode";
import { formatThaiDateWithDay } from "@/lib/thai-date";
import { Btn, C } from "./ui";
import { TICKET_STATUS, ticketPayload, type TicketBooking } from "@/lib/ticket";

/** ขนาดตัวอักษรบนตั๋ว (px) — globals.css บังคับ 17px ใน .dash-content จึงต้องระบุเอง */
const PX = { label: 11, value: 12, title: 13, total: 18 } as const;

/**
 * ตั๋วการจอง 1 ใบ — แสดงเป็นบัตร + ปุ่ม ดู/ดาวน์โหลด/คัดลอกลิงก์/ยืนยัน/ยกเลิก
 * (พอร์ตพฤติกรรมจาก p19-arena: BookingTicket)
 */
export function BookingTicketCard({
  ticket,
  onConfirm,
  onCancel,
  onCopyLink,
  ticketHref,
  hideActions = false,
}: {
  ticket: TicketBooking;
  onConfirm?: () => void;
  onCancel?: () => void;
  onCopyLink?: () => void;
  /** ลิงก์หน้าตั๋วออนไลน์ (/ticket/...) — ถ้าใส่จะแสดงปุ่มเปิดหน้าตั๋ว */
  ticketHref?: string;
  hideActions?: boolean;
}) {
  const [qr, setQr] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const dialogCardRef = useRef<HTMLDivElement>(null);
  const status = TICKET_STATUS[ticket.status] ?? TICKET_STATUS.pending;
  const cancelled = ticket.status === "cancelled";

  useEffect(() => {
    let alive = true;
    generateBookingQR(ticketPayload(ticket))
      .then((data) => { if (alive) setQr(data); })
      .catch(() => { if (alive) setQr(null); });
    return () => { alive = false; };
  }, [ticket]);

  /** ดาวน์โหลดเป็น PNG (html-to-image — ไลบรารีที่มีอยู่ในโปรเจกต์) */
  async function download(ref: RefObject<HTMLDivElement | null>) {
    if (!ref.current) return;
    setDownloading(true);
    try {
      const url = await toPng(ref.current, { pixelRatio: 3, backgroundColor: "#ffffff", cacheBust: true });
      const a = document.createElement("a");
      a.href = url;
      a.download = `ticket-${ticket.code}.png`;
      a.click();
    } catch {
      /* ถ้า export ไม่ได้ (เบราว์เซอร์บล็อก) ปล่อยผ่าน — ปุ่มไม่ค้าง */
    } finally {
      setDownloading(false);
    }
  }

  /** หน้าตาตั๋ว — ใช้ทั้งบนการ์ดและใน dialog */
  const renderTicket = (ref: RefObject<HTMLDivElement | null>) => (
    <div
      ref={ref}
      style={{
        width: 300,
        background: "#fff",
        border: `1px solid ${C.line}`,
        borderRadius: 16,
        overflow: "hidden",
        opacity: cancelled ? 0.65 : 1,
      }}
    >
      <div style={{ background: C.navy, color: "#fff", padding: "12px 14px" }}>
        <div className="flex items-center justify-between gap-2">
          <span style={{ fontSize: PX.label, letterSpacing: 1.4, opacity: 0.75 }}>P19 AVENUE · BANGKOK</span>
          <span style={{ fontSize: PX.label, fontWeight: 700 }}>#{ticket.code}</span>
        </div>
        <div style={{ fontSize: PX.title + 3, fontWeight: 800, marginTop: 2 }}>123 Pickleball Court</div>
        <div style={{ fontSize: PX.label, opacity: 0.75 }}>บัตรจองสนาม · Pickleball Ticket</div>
      </div>

      <div className="flex flex-col items-center" style={{ padding: "10px 14px 4px" }}>
        <div
          style={{ width: 132, height: 132, border: `1px dashed ${C.line}`, borderRadius: 10, display: "grid", placeItems: "center" }}
        >
          {qr ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qr} alt={`QR ${ticket.code}`} width={120} height={120} />
          ) : (
            <span style={{ fontSize: PX.label, color: C.muted }}>กำลังสร้าง QR…</span>
          )}
        </div>
        <div style={{ fontSize: PX.label, color: C.muted, marginTop: 4 }}>สแกน QR เพื่อยืนยันการจอง</div>
      </div>

      <div style={{ padding: "6px 14px 12px", borderTop: `1px dashed ${C.line}`, marginTop: 8 }}>
        {[
          { icon: <CalendarDays className="h-3.5 w-3.5" />, label: "วันที่", value: formatThaiDateWithDay(ticket.bookingDate) },
          { icon: <MapPin className="h-3.5 w-3.5" />, label: "สนาม", value: ticket.courtName },
          { icon: <Clock className="h-3.5 w-3.5" />, label: "เวลา", value: `${ticket.startTime} – ${ticket.endTime} (${ticket.hours} ชม.)` },
          { icon: <User className="h-3.5 w-3.5" />, label: "ลูกค้า", value: ticket.playerName },
          { icon: <Phone className="h-3.5 w-3.5" />, label: "โทร", value: ticket.playerPhone },
        ].map((row) => (
          <div key={row.label} className="flex items-start gap-2" style={{ padding: "3px 0", color: C.ink }}>
            <span style={{ color: C.navy, marginTop: 1 }}>{row.icon}</span>
            <span style={{ fontSize: PX.label, color: C.muted, width: 44, flexShrink: 0 }}>{row.label}</span>
            <span style={{ fontSize: PX.value, fontWeight: 600, flex: 1 }}>{row.value}</span>
          </div>
        ))}

        <div className="flex items-end justify-between" style={{ marginTop: 6, paddingTop: 6, borderTop: `1px solid ${C.line}` }}>
          <span style={{ fontSize: PX.label, color: C.muted }}>รวมทั้งสิ้น</span>
          <span style={{ fontSize: PX.total, fontWeight: 800, color: C.navy }}>{ticket.total.toLocaleString()} ฿</span>
        </div>
        <div className="flex items-center justify-between" style={{ marginTop: 6 }}>
          <span style={{ background: status.bg, color: status.color, fontSize: 10, fontWeight: 700, padding: "2px 8px", borderRadius: 999 }}>
            {status.label}
          </span>
          <span style={{ fontSize: 10, color: C.muted }}>แสดงตั๋วนี้ที่เคาน์เตอร์</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <div>
        {renderTicket(cardRef)}

        {!hideActions && (
          <div className="mt-2 flex items-center justify-between gap-1">
            <div className="flex items-center gap-1">
              {onConfirm && !cancelled && ticket.status !== "review" && (
                <Btn size="sm" variant="soft" onClick={onConfirm} aria-label="ยืนยันสลิป">ยืนยัน</Btn>
              )}
              {onCancel && !cancelled && (
                <Btn size="sm" variant="danger" onClick={onCancel} aria-label="ยกเลิก">ยกเลิก</Btn>
              )}
            </div>
            <div className="flex items-center gap-1">
              {onCopyLink && (
                <Btn size="sm" variant="soft" onClick={onCopyLink} aria-label="คัดลอกลิงก์ตั๋ว">
                  <Link2 className="h-3 w-3" />
                </Btn>
              )}
              <Btn size="sm" variant="soft" onClick={() => setOpen(true)} aria-label="ดูตั๋ว">
                <Eye className="h-3 w-3" />
              </Btn>
              {ticketHref && (
                <a
                  href={ticketHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="เปิดหน้าตั๋วออนไลน์"
                  className="inline-flex items-center rounded-lg"
                  style={{ background: C.blueLight, color: C.navy, padding: "4px 8px" }}
                >
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
              <Btn size="sm" onClick={() => void download(cardRef)} disabled={downloading} aria-label="ดาวน์โหลด">
                {downloading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Download className="h-3 w-3" />}
              </Btn>
            </div>
          </div>
        )}
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: "rgba(0,0,0,0.7)" }}
          onClick={() => setOpen(false)}
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-4" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex items-center justify-between">
              <span style={{ fontSize: 15, fontWeight: 800, color: C.navy }}>ตั๋วการจอง #{ticket.code}</span>
              <button type="button" onClick={() => setOpen(false)} aria-label="ปิด" style={{ color: C.muted }}>✕</button>
            </div>
            <div className="flex justify-center">{renderTicket(dialogCardRef)}</div>
            <div className="mt-3 flex gap-2">
              <Btn variant="soft" onClick={() => setOpen(false)}>ปิด</Btn>
              <Btn onClick={() => void download(dialogCardRef)} disabled={downloading}>
                {downloading ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <Download className="mr-1 h-3 w-3" />} ดาวน์โหลด
              </Btn>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

