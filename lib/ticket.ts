/**
 * ตัวช่วยเรื่องตั๋วการจอง (ใช้ได้ทั้ง server component และ client component)
 * — แยกออกจาก components/admin/booking-ticket.tsx เพราะไฟล์นั้นเป็น "use client"
 */

/** ข้อมูลตั๋ว 1 ใบ (แปลงจากแถวการจองในตาราง bookings) */
export interface TicketBooking {
  id: string;
  /** รหัสตั๋ว 8 หลัก (แสดงบนตั๋ว/QR) */
  code: string;
  bookingDate: string;
  status: string;
  playerName: string;
  playerPhone: string;
  courtName: string;
  /** "16:00" */
  startTime: string;
  /** "19:00" */
  endTime: string;
  /** จำนวนชั่วโมงที่จอง (hours.length) */
  hours: number;
  total: number;
}

/**
 * รหัสตั๋ว 8 หลัก (4 ตัวอักษร + 4 ตัวเลข) แบบ deterministic จาก id
 * — p19-123 ไม่มีคอลัมน์ ticket_code จึงคำนวณจาก id ให้คงที่ทุกครั้ง
 */
export function getTicketCode(id: string): string {
  const letters = (id.replace(/[^a-zA-Z]/g, "") + "PPPP").slice(0, 4).toUpperCase();
  const digits = ("0000" + id.replace(/[^0-9]/g, "")).slice(-4);
  return `${letters}${digits}`;
}

/** ข้อความใน QR — ข้อมูลการจองที่เคาน์เตอร์ใช้ตรวจสอบ */
export function ticketPayload(t: TicketBooking): string {
  return [
    "123 Pickleball Court · P19 Avenue",
    `รหัสจอง: ${t.code}`,
    `วันที่: ${t.bookingDate}`,
    `สนาม: ${t.courtName}`,
    `เวลา: ${t.startTime} - ${t.endTime} (${t.hours} ชม.)`,
    `ชื่อ: ${t.playerName}`,
    `โทร: ${t.playerPhone}`,
    `ยอดรวม: ${t.total} บาท`,
  ].join("\n");
}

/** ป้ายสถานะการจอง (สีพื้น/สีตัวอักษร) */
export const TICKET_STATUS: Record<string, { label: string; bg: string; color: string }> = {
  pending: { label: "รอยืนยันสลิป", bg: "#fef3c7", color: "#92400e" },
  review: { label: "ยืนยันแล้ว", bg: "#dcfce7", color: "#166534" },
  cancelled: { label: "ยกเลิก", bg: "#fee2e2", color: "#991b1b" },
};

/** แปลงชั่วโมงที่จอง (array ของชั่วโมง) → ช่วงเวลาเริ่ม/สิ้นสุด + จำนวนชั่วโมง */
export function hoursToRange(hours: readonly number[]): { startTime: string; endTime: string; hours: number } {
  const sorted = [...hours].sort((a, b) => a - b);
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  return {
    startTime: first === undefined ? "-" : `${String(first).padStart(2, "0")}:00`,
    endTime: last === undefined ? "-" : `${String(last + 1).padStart(2, "0")}:00`,
    hours: sorted.length,
  };
}
