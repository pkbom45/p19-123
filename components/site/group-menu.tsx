"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MEMBER_GROUPS } from "@/components/site/groups";

/** กลุ่มเมนู 3 การ์ด (โปรไฟล์ / กิจกรรม / โค้ช) — อยู่ใต้ SiteHeader ในทุกหน้า /member */
export function GroupMenu() {
  const pathname = usePathname();

  return (
    <nav className="grid grid-cols-3 gap-3" aria-label="เมนูสมาชิก">
      {MEMBER_GROUPS.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(href + "/");
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            style={active ? { color: "#fff" } : undefined}
            className={
              "flex flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 font-medium transition-colors " +
              (active ? "bg-[#15334d] text-white shadow-sm" : "bg-[#e6f1f7] text-[#15334d] hover:bg-[#a9d4ec]")
            }
          >
            <Icon className="h-4 w-4" />
            <span className="text-xs sm:text-sm">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
