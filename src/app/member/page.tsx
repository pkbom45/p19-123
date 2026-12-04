import { GroupMenu } from "@/components/site/group-menu";
import { LoginGate } from "@/components/site/login-gate";
import { MemberBookings } from "@/components/site/member-bookings";

export const metadata = { title: "สมาชิก — 123 Pickleball Court" };

/** หน้าศูนย์กลางสมาชิก (/member) — ล็อกอินก่อน แล้วแสดงเมนูย่อย + ตั๋วการจองของฉัน */
export default function MemberPage() {
  return (
    <LoginGate>
      <GroupMenu />
      <MemberBookings />
    </LoginGate>
  );
}
