"use client";

import { useState } from "react";
import { Loader2, Unplug } from "lucide-react";
import { signOut } from "next-auth/react";
import { apiUrl } from "@/lib/api";

/**
 * ปุ่มออกจากระบบ
 * 1) POST /api/wallet/logout  → ล้างคุกกี้เซสชันของแอป (p19_customer_session)
 * 2) signOut() ของ next-auth → ล้างเซสชัน Google
 * 3) reload                   → กลับสู่สถานะเริ่มต้น
 */
export function LogoutButton() {
  const [loading, setLoading] = useState(false);

  const handleLogout = async () => {
    if (loading) return;
    setLoading(true);
    try {
      await fetch(apiUrl("/api/wallet/logout"), { method: "POST" });
      await signOut({ redirect: false });
      window.location.reload();
    } catch {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      aria-label="ออกจากระบบ"
      title="ออกจากระบบ"
      className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted)] transition-colors hover:bg-[var(--blue-light)] hover:text-[var(--ink)] disabled:opacity-60"
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Unplug className="h-4 w-4" />}
    </button>
  );
}
