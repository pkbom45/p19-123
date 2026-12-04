import { redirect } from "next/navigation";
import { getSessionLevelFromCookies } from "@/lib/require-admin";
import { canAccessDashboard } from "@/lib/permissions";
import { LpHeader } from "@/components/site/lp-header";
import { LpFooter } from "@/components/site/lp-footer";
import "../landing.css";

/** พื้นที่แอดมิน — ห้าม Google จัดทำดัชนี (robots.txt ก็ปิดไว้แล้ว) */
export const metadata = { robots: { index: false, follow: false } };

/** Server guard for every page under /dashboard — requires an Admin (or Super admin) session. */
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getSessionLevelFromCookies();
  if (!session || !canAccessDashboard(session.level)) redirect("/login");
  return (
    <div className="landing flex min-h-screen flex-col">
      <LpHeader />
      <main className="w-full flex-1 px-4 py-6 lg:px-8">{children}</main>
      <LpFooter />
    </div>
  );
}
