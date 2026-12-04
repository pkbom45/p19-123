"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { C } from "@/components/admin/ui";
import { BookingsPanel, OverviewPanel, SettingsPanel, SlipsPanel } from "@/components/admin/panels";
import { MembersPanel } from "@/components/admin/members";
import { WalletPanel } from "@/components/admin/wallet-panel";
import { ReceiptsPanel } from "@/components/admin/shop";
import { PosShop } from "@/components/admin/pos-shop";
import { LinePanel } from "@/components/admin/line-panel";
import { SlipUploadPanel } from "@/components/admin/slip-upload";
import { ShopSettingPanel } from "@/components/admin/shop-setting";
import { BarcodePanel } from "@/components/admin/barcode-panel";
import { BookingTicketsPanel } from "@/components/admin/booking-tickets-panel";
import { UsersPanel } from "@/components/admin/users-panel";
import { ResourcePanels } from "@/components/admin/ResourcePanels";
import { DASHBOARD_GROUPS, type DashboardSection } from "@/components/admin/nav";
import { LogoutButton } from "@/components/site/logout-button";

const ACTIVE: React.CSSProperties = { background: C.navy, color: "#fff" };
const IDLE: React.CSSProperties = { color: C.navy };

/** เมนูด้านซ้าย (กลุ่ม collapsible) + เนื้อหาตาม section ที่มาจาก URL */
export function DashboardView({ section }: { section: DashboardSection }) {
  // เปิดทุกกลุ่มไว้ก่อน (BTN กดเพื่อยุบ/ขยาย)
  const [openMap, setOpenMap] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const g of DASHBOARD_GROUPS) init[g.key] = true;
    return init;
  });
  const toggle = (k: string) => setOpenMap((s) => ({ ...s, [k]: !s[k] }));

  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-start md:gap-6">
      {/* Left: grouped menu */}
      <aside className="md:w-64 md:shrink-0">
        <nav className="flex flex-col gap-4" aria-label="เมนูแดชบอร์ด">
          {DASHBOARD_GROUPS.map((g) => {
            // ภาพรวม (เดี่ยว)
            if (!g.label) {
              const it = g.items[0];
              return (
                <Link
                  key={it.id}
                  href={`/dashboard/${it.id}`}
                  aria-current={section === it.id ? "page" : undefined}
                  className="rounded-lg px-3 py-2 text-base font-medium transition-colors"
                  style={{ ...(section === it.id ? ACTIVE : IDLE), fontSize: 18, fontWeight: 600 }}
                >
                  {it.label}
                </Link>
              );
            }
            const isOpen = !!openMap[g.key];
            return (
              <div key={g.key} className="overflow-hidden rounded-lg border" style={{ borderColor: "var(--line)" }}>
                <button
                  type="button"
                  onClick={() => toggle(g.key)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between px-3 py-2 text-sm font-bold transition-colors hover:bg-[var(--blue-light)]"
                  style={{ color: C.navy, fontSize: 18, fontWeight: 700 }}
                >
                  {g.label}
                  <ChevronDown className={"h-4 w-4 transition-transform " + (isOpen ? "" : "-rotate-90")} />
                </button>
                {isOpen && (
                  <div className="flex flex-col gap-1 px-1.5 pb-1.5">
                    {g.items.map((it) => {
                      const on = section === it.id;
                      return (
                        <Link
                          key={it.id}
                          href={`/dashboard/${it.id}`}
                          aria-current={on ? "page" : undefined}
                          className="rounded-md px-3 py-1.5 text-sm font-medium transition-colors hover:bg-[var(--blue-light)]"
                          style={{ ...(on ? ACTIVE : IDLE), fontSize: 17, fontWeight: 500 }}
                        >
                          {it.label}
                        </Link>
                      );
                    })}
                    {/* ปุ่มออกจากระบบ — ใต้รายการของหมวด admin */}
                    {g.key === "admin" && (
                      <div className="mt-1 border-t pt-1.5" style={{ borderColor: "var(--line)" }}>
                        <LogoutButton variant="menu" />
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      </aside>

      {/* Right: content */}
      <div className="dash-content min-w-0 flex-1">
        {section === "overview" && <OverviewPanel />}
        {section === "bookings" && <BookingsPanel />}
        {section === "slips" && <SlipsPanel />}
        {section === "members" && <MembersPanel />}
        {section === "topups" && <WalletPanel />}
        {section === "pos" && <PosShop />}
        {section === "line" && <LinePanel />}
        {section === "slip" && <SlipUploadPanel />}
        {section === "shop-products" && <ShopSettingPanel />}
        {section === "barcode" && <BarcodePanel />}
        {section === "booking-ticket" && <BookingTicketsPanel />}
        {section === "user" && <UsersPanel />}
        {section === "receipts" && <ReceiptsPanel />}
        {section === "settings" && <SettingsPanel />}
        <ResourcePanels section={section} />
      </div>
    </div>
  );
}

