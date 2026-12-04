import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { BookingTicketCard } from "@/components/admin/booking-ticket";
import { getTicketCode, hoursToRange, type TicketBooking } from "@/lib/ticket";

export const dynamic = "force-dynamic";

/** หน้าตั๋วส่วนตัว (มีชื่อ/เบอร์ลูกค้า) — ห้าม Google จัดทำดัชนี */
export const metadata = { robots: { index: false, follow: false } };

/**
 * หน้าตั๋วออนไลน์ (public) — /ticket/<bookingId>
 * พอร์ตจาก p19-arena: /ticket/[id] — ลูกค้าเปิดลิงก์นี้เพื่อดู/บันทึกภาพตั๋วเอง
 */
export default async function TicketPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = getDb();
  const row = db
    .prepare("SELECT id,name,phone,date,court,hours,total,status FROM bookings WHERE id = ?")
    .get(id) as
    | { id: string; name: string; phone: string; date: string; court: number; hours: string; total: number; status: string }
    | undefined;
  if (!row) notFound();

  const range = hoursToRange(JSON.parse(row.hours) as number[]);
  const courtRow = db.prepare("SELECT name FROM courts WHERE id = ?").get(`court-${row.court}`) as { name: string } | undefined;

  const ticket: TicketBooking = {
    id: row.id,
    code: getTicketCode(row.id),
    bookingDate: row.date,
    status: row.status,
    playerName: row.name,
    playerPhone: row.phone,
    courtName: courtRow?.name ?? `สนาม ${row.court}`,
    ...range,
    total: row.total,
  };

  return (
    <main className="flex min-h-screen flex-col items-center px-4 py-8" style={{ background: "#f7f8f5" }}>
      <p style={{ fontSize: 12, color: "#75838b", marginBottom: 12 }}>
        บัตรจองสนาม · 123 Pickleball Court (P19 Avenue)
      </p>
      <BookingTicketCard ticket={ticket} hideActions />
      <p style={{ fontSize: 11, color: "#75838b", marginTop: 12 }}>แสดงตั๋วนี้ที่เคาน์เตอร์เพื่อยืนยันการจอง</p>
    </main>
  );
}
