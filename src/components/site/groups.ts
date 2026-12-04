import { GraduationCap, IdCard, Trophy } from "lucide-react";

/** เมนูย่อยของพื้นที่สมาชิก (/member) — ใช้ร่วมทุกหน้าใต้ /member */
export const MEMBER_GROUPS = [
  { href: "/member/profile/user", label: "โปรไฟล์", desc: "ข้อมูลบัญชีและกระเป๋าเงิน", icon: IdCard },
  { href: "/member/activities", label: "กิจกรรม", desc: "ทัวร์นาเมนต์และโปรโมชั่น", icon: Trophy },
  { href: "/member/coach", label: "โค้ช", desc: "ตารางสอนและโปรไฟล์โค้ช", icon: GraduationCap },
] as const;

export type MemberGroup = (typeof MEMBER_GROUPS)[number];
