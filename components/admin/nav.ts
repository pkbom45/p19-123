/** เมนูแดชบอร์ด — 1 รายการ = 1 URL (/dashboard/<id>) */
export const DASHBOARD_NAV = [
  { id: "overview", label: "ภาพรวม" },
  { id: "courts", label: "สนาม" },
  { id: "bookings", label: "การจอง" },
  { id: "slips", label: "สลิป" },
  { id: "booking-ticket", label: "ตั๋วการจอง" },
  { id: "members", label: "สมาชิก" },
  { id: "topups", label: "เติมเงิน" },
  { id: "price-rules", label: "กฎราคา" },
  { id: "time-slots", label: "ช่วงเวลา" },
  { id: "equipment", label: "อุปกรณ์เช่า" },
  { id: "user", label: "ผู้ใช้" },
  { id: "line", label: "LINE" },
  { id: "slip", label: "สลิปอัปโหลด" },
  { id: "shop-products", label: "สินค้า" },
  { id: "barcode", label: "บาร์โค้ด" },
  { id: "shop-categories", label: "หมวดสินค้า" },
  { id: "pos", label: "ขาย (POS)" },
  { id: "receipts", label: "ใบเสร็จ" },
  { id: "settings", label: "ตั้งค่า" },
] as const;

export type DashboardSection = (typeof DASHBOARD_NAV)[number]["id"];

export function isDashboardSection(value: string): value is DashboardSection {
  return DASHBOARD_NAV.some((item) => item.id === value);
}

export interface NavItem { id: DashboardSection; label: string }
export interface NavGroup { key: string; label: string | null; items: NavItem[] }

/**
 * โครงเมนูด้านข้าง (แสดงเป็นกลุ่ม collapsible)
 * ภาพรวม เดี่ยว · หมวดสนาม · หมวด POS
 * หมายเหตุ: "members" ยังเข้าถึงได้ผ่าน /dashboard/members (ไม่อยู่ในเมนูกลุ่มตามที่กำหนด)
 */
export const DASHBOARD_GROUPS: NavGroup[] = [
  { key: "overview", label: null, items: [{ id: "overview", label: "ภาพรวม" }] },
  {
    key: "court",
    label: "หมวดสนาม",
    items: [
      { id: "bookings", label: "การจอง" },
      { id: "slips", label: "สลิป" },
      { id: "booking-ticket", label: "ตั๋วการจอง" },
      { id: "topups", label: "เติมเงิน" },
      { id: "courts", label: "สนาม" },
      { id: "price-rules", label: "กฎราคา" },
      { id: "time-slots", label: "ช่วงเวลา" },
    ],
  },
  {
    key: "pos",
    label: "หมวด POS",
    items: [
      { id: "pos", label: "ขาย pos" },
      { id: "receipts", label: "ใบเสร็จ" },
      { id: "shop-categories", label: "หมวดสินค้า" },
      { id: "equipment", label: "อุปกรณ์เช่า" },
      { id: "settings", label: "ตั้งค่า" },
    ],
  },
  {
    key: "admin",
    label: "หมวด admin",
    items: [
      { id: "user", label: "ผู้ใช้" },
      { id: "line", label: "LINE" },
      { id: "slip", label: "สลิป (แนบ/ตรวจ)" },
      { id: "shop-products", label: "ตั้งค่าร้าน (POS)" },
      { id: "barcode", label: "บาร์โค้ด" },
    ],
  },
];

