"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { signIn, signOut } from "next-auth/react";
import { Loader2, LogOut } from "lucide-react";
import { apiUrl } from "@/lib/api";

/** โลโก้ Google (ตามแบรนด์ไกด์) */
function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.86c2.26-2.09 3.56-5.17 3.56-8.87z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A11.99 11.99 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29a7.2 7.2 0 0 1 0-4.58V6.62H1.29a11.99 11.99 0 0 0 0 10.76l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.7 0 3.99 2.47 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z" />
    </svg>
  );
}

/** โลโก้ LINE */
function LineIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2C6.5 2 2 5.8 2 10.4c0 2.8 1.5 5.3 3.8 7l-1 3.6 4.2-2.2c1 .3 2 .4 3 .4 5.5 0 10-3.8 10-8.4S17.5 2 12 2z" />
    </svg>
  );
}

/**
 * บล็อกจัดการบัญชีบนหน้า /member/profile/user
 * - ออกจากระบบ
 * - เข้าสู่ระบบด้วย Google / LINE
 * ใช้สีตัวอักษรเป็น inline style เพื่อกัน cascade บั๊ก `a/button{color:inherit}` ที่ทับ text-white
 */
export function AccountActions() {
  const pathname = usePathname();
  const [busy, setBusy] = useState<null | "logout" | "google" | "line">(null);

  const handleLogout = async () => {
    if (busy) return;
    setBusy("logout");
    try {
      await fetch(apiUrl("/api/wallet/logout"), { method: "POST" });
      await signOut({ redirect: false });
      window.location.reload();
    } catch {
      setBusy(null);
    }
  };

  const handleGoogle = () => {
    if (busy) return;
    setBusy("google");
    void signIn("google", { callbackUrl: `/login/complete?next=${encodeURIComponent(pathname)}` });
  };

  const handleLine = () => {
    if (busy) return;
    setBusy("line");
    window.location.href = apiUrl(`/api/line-login?next=${encodeURIComponent(pathname)}`);
  };

  return (
    <div className="mt-4 space-y-3">
      {/* ออกจากระบบ */}
      <button
        type="button"
        onClick={handleLogout}
        disabled={busy !== null}
        style={{ background: "#dc2626", color: "#fff" }}
        className="flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-base font-medium transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {busy === "logout" ? <Loader2 className="h-5 w-5 animate-spin" /> : <LogOut className="h-5 w-5" />}
        ออกจากระบบ
      </button>

      <div className="flex items-center gap-3 py-1">
        <span className="h-px flex-1" style={{ background: "var(--line)" }} />
        <span className="text-xs" style={{ color: "var(--muted)" }}>หรือเข้าสู่ระบบด้วย</span>
        <span className="h-px flex-1" style={{ background: "var(--line)" }} />
      </div>

      {/* เข้าสู่ระบบด้วย Google */}
      <button
        type="button"
        onClick={handleGoogle}
        disabled={busy !== null}
        style={{ background: "#fff", color: "var(--ink)", border: "1px solid var(--line)" }}
        className="flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-base font-medium transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {busy === "google" ? <Loader2 className="h-5 w-5 animate-spin" /> : <GoogleIcon className="h-5 w-5" />}
        เข้าสู่ระบบด้วย Google
      </button>

      {/* เข้าสู่ระบบด้วย LINE */}
      <button
        type="button"
        onClick={handleLine}
        disabled={busy !== null}
        style={{ background: "#06C755", color: "#fff" }}
        className="flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-base font-medium transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        <LineIcon className="h-5 w-5" />
        เข้าสู่ระบบด้วย LINE
      </button>
    </div>
  );
}