import { LpHeader } from "@/components/site/lp-header";
import { LpFooter } from "@/components/site/lp-footer";
import "../landing.css";

/** พื้นที่สมาชิก (ข้อมูลส่วนตัว) — ห้าม Google จัดทำดัชนี */
export const metadata = { robots: { index: false, follow: false } };

/** Shell ของพื้นที่สมาชิก (/member/**) — navbar/footer ชุดเดียวกับทุกหน้า + โทนสีตามธีม */
export default function MemberLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="landing flex min-h-screen flex-col">
      <LpHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">{children}</main>
      <LpFooter />
    </div>
  );
}
