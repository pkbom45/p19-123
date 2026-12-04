"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarPlus, LayoutDashboard, Phone, Users } from "lucide-react";
import { LogoutButton } from "@/components/site/logout-button";

/** เมนูหลักของ header — การ์ดใหญ่ 3 ใบ */
const MENU_ITEMS = [
  { href: "/book", label: "จองสนาม", icon: CalendarPlus },
  { href: "/member", label: "สมาชิก", icon: Users },
  { href: "/dashboard", label: "แดชบอร์ด", icon: LayoutDashboard },
] as const;

/** Header ร่วม: โลโก้ + เมนูหลัก (การ์ด) + แดชบอร์ด/ออกจากระบบ/ติดต่อเรา */
export function SiteHeader({ showLogout = true }: { showLogout?: boolean } = {}) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/80 backdrop-blur-md">
      <div className="mx-auto w-full max-w-2xl px-4 py-3">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <img
              src="/picture/123PKB-Logo-09.png"
              alt="123 Pickleball — P19 Avenue"
              className="h-30 w-auto object-contain"
            />
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/dashboard"
              aria-label="แดชบอร์ด"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              <LayoutDashboard className="h-4 w-4" />
            </Link>
            {showLogout && <LogoutButton />}
            <a href="tel:064-542-9166" className="flex items-center gap-1.5 text-sm text-emerald-600 hover:text-emerald-700">
              <Phone className="h-4 w-4" />
              <span className="hidden sm:inline">ติดต่อเรา</span>
            </a>
          </div>
        </div>

        <nav className="mt-3 grid grid-cols-3 gap-3" aria-label="เมนูหลัก">
          {MENU_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(href + "/");
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={
                  "flex h-24 flex-col items-center justify-center gap-2 rounded-xl px-2 font-medium transition-colors " +
                  (active ? "bg-emerald-500 text-white shadow-sm" : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100")
                }
              >
                <Icon className="h-6 w-6" />
                <span className="text-sm sm:text-base">{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
