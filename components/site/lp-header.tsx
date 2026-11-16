"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Menu, Users, X } from "lucide-react";
import { LpBrand } from "@/components/site/lp-brand";

/** เมนูหลักของหน้าแรก (ใช้ anchor ไปหน้า / เพื่อให้กดได้จากทุกหน้า) */
const NAV = [
  { href: "/#about", label: "รู้จักเรา" },
  { href: "/#courts", label: "สนามของเรา" },
  { href: "/#rates", label: "ราคา" },
  { href: "/#visit", label: "การเดินทาง" },
] as const;

/** Header สไตล์หน้าแรก (landing) — ใช้ให้ /book กลมกลืนกับ / */
export function LpHeader() {
  const [menu, setMenu] = useState(false);

  return (
    <header className="lp-header">
      <Link href="/" aria-label="123 Pickleball หน้าหลัก">
        <LpBrand />
      </Link>
      <nav className={menu ? "lp-nav open" : "lp-nav"} aria-label="เมนูแนะนำสนาม">
        {NAV.map(({ href, label }) => (
          <a key={href} href={href} onClick={() => setMenu(false)}>
            {label}
          </a>
        ))}
      </nav>
      <div className="lp-header-cta">
        <Link href="/member" className="lp-button blue header-book">
          สมาชิก <Users size={16} />
        </Link>
        <Link href="/book" className="lp-button navy header-book">
          จองสนาม <ArrowUpRight size={17} />
        </Link>
      </div>
      <button className="lp-menu" aria-label="เปิดปิดเมนู" aria-expanded={menu} onClick={() => setMenu(!menu)}>
        {menu ? <X /> : <Menu />}
      </button>
    </header>
  );
}
