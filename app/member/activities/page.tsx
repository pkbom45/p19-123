import Link from "next/link";
import { PartyPopper, Trophy } from "lucide-react";
import { GroupMenu } from "@/components/site/group-menu";
import { LoginGate } from "@/components/site/login-gate";

export const metadata = { title: "กิจกรรม — 123 Pickleball Court" };

/** /member/activities — เมนูย่อยกิจกรรม + placeholder */
export default function MemberActivitiesPage() {
  return (
    <LoginGate>
      <GroupMenu />
      <nav className="mt-6 grid grid-cols-3 gap-3" aria-label="เมนูย่อยกิจกรรม">
        <Link
          href="/member/activities/party-match"
          className="flex h-8 items-center justify-center gap-1.5 rounded-lg border border-[var(--blue)] bg-white px-3 text-xs font-medium text-[var(--navy)] transition-colors hover:bg-[var(--blue-light)] sm:text-sm"
        >
          <PartyPopper className="h-3.5 w-3.5" />
          <span>Party Match</span>
        </Link>
      </nav>
      <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--line)] bg-white/60 py-20 text-center">
        <Trophy className="mb-4 h-12 w-12 text-[var(--muted)]" />
        <p className="text-lg font-semibold text-[var(--ink)]">กิจกรรม</p>
        <p className="mt-2 max-w-sm text-sm text-[var(--muted)]">กำลังพัฒนา — ทัวร์นาเมนต์และโปรโมชั่น เร็ว ๆ นี้</p>
      </div>
    </LoginGate>
  );
}
