import { GraduationCap } from "lucide-react";
import { GroupMenu } from "@/components/site/group-menu";
import { LoginGate } from "@/components/site/login-gate";

export const metadata = { title: "จองโค้ช — 123 Pickleball Court" };

/** /member/coach — จองโค้ช (placeholder) */
export default function MemberCoachPage() {
  return (
    <LoginGate>
      <GroupMenu />
      <div className="mt-6">
        <h2 className="text-lg font-bold text-[var(--ink)]">จองโค้ช</h2>
        <p className="text-sm text-[var(--muted)]">เลือกแพ็กเกจโค้ช แล้วเลือกวันและเวลาที่ต้องการ</p>
      </div>
      <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--line)] bg-white/60 py-20 text-center">
        <GraduationCap className="mb-4 h-12 w-12 text-[var(--muted)]" />
        <p className="text-lg font-semibold text-[var(--ink)]">โค้ช</p>
        <p className="mt-2 max-w-sm text-sm text-[var(--muted)]">กำลังพัฒนา — ตารางสอนและโปรไฟล์โค้ช เร็ว ๆ นี้</p>
      </div>
    </LoginGate>
  );
}
