import { PartyPopper } from "lucide-react";
import { GroupMenu } from "@/components/site/group-menu";
import { LoginGate } from "@/components/site/login-gate";

export const metadata = { title: "Party Match — 123 Pickleball Court" };

/** /member/activities/party-match — placeholder */
export default function PartyMatchPage() {
  return (
    <LoginGate>
      <GroupMenu />
      <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--line)] bg-white/60 py-20 text-center">
        <PartyPopper className="mb-4 h-12 w-12 text-[var(--muted)]" />
        <p className="text-lg font-semibold text-[var(--ink)]">Party Match</p>
        <p className="mt-2 max-w-sm text-sm text-[var(--muted)]">กำลังพัฒนา — ระบบจับคู่เล่นแบบปาร์ตี้ เร็ว ๆ นี้</p>
      </div>
    </LoginGate>
  );
}
