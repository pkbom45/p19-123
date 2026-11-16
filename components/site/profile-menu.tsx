"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ticket, UserRound, Wallet } from "lucide-react";

/** เมนูย่อยของโปรไฟล์ — ตั๋ว / กระเป๋าเงิน / ผู้ใช้ (ตัดแท็บ "โปรไฟล์" ที่ซ้ำกับ "ผู้ใช้") */
const SUB_MENUS = [
  { href: "/member/ticket", label: "ตั๋ว", icon: Ticket },
  { href: "/member/profile/wallet", label: "กระเป๋าเงิน", icon: Wallet },
  { href: "/member/profile/user", label: "ผู้ใช้", icon: UserRound },
] as const;

export function ProfileMenu() {
  const pathname = usePathname();

  return (
    <nav className="mt-6 grid w-full grid-cols-3 gap-[3px] rounded-lg bg-[var(--blue-light)] p-[3px]" aria-label="เมนูโปรไฟล์">
      {SUB_MENUS.map(({ href, label, icon: Icon }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={
              "flex h-8 items-center justify-center gap-1.5 rounded-md px-2 text-sm font-medium transition-colors " +
              (active ? "bg-white text-[var(--ink)] shadow-sm" : "text-[var(--muted)] hover:text-[var(--ink)]")
            }
          >
            <Icon className="h-4 w-4" />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
