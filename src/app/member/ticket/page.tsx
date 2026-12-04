import { GroupMenu } from "@/components/site/group-menu";
import { LoginGate } from "@/components/site/login-gate";
import { ProfileMenu } from "@/components/site/profile-menu";
import { MemberBookings } from "@/components/site/member-bookings";

export const metadata = { title: "ตั๋วการจอง — 123 Pickleball Court" };

/** /member/ticket — ตั๋วการจองของผู้ใช้ (แทนแท็บ "บัญชี" เดิม) */
export default function MemberTicketPage() {
  return (
    <LoginGate>
      <GroupMenu />
      <ProfileMenu />
      <MemberBookings />
    </LoginGate>
  );
}
