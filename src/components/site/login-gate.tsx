"use client";

import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { getSession, signIn } from "next-auth/react";
import { Loader2, LockKeyhole } from "lucide-react";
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

/**
 * บล็อกเข้าสู่ระบบของพื้นที่สมาชิก — แสดงก่อนเนื้อหาทุกครั้ง
 * - ยังไม่ล็อกอิน → โชว์ปุ่ม Google / LINE และไม่แสดง children
 * - ล็อกอินแล้ว → แสดง children
 * - กลับจาก Google (next-auth) → สะพานไปคุกกี้เซสชันของแอปแล้วรีเฟรช
 */
export function LoginGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch(apiUrl("/api/wallet/session"), { cache: "no-store" });
        const data: unknown = res.ok ? await res.json() : null;
        const ok = typeof data === "object" && data !== null && "authenticated" in data && Boolean((data as { authenticated?: boolean }).authenticated);
        if (!cancelled) setAuthenticated(ok);
      } catch {
        if (!cancelled) setAuthenticated(false);
      } finally {
        if (!cancelled) setChecking(false);
      }
    };
    void load();
    return () => { cancelled = true; };
  }, []);

  /** กลับจาก Google → sync เป็นคุกกี้เซสชันของแอป */
  useEffect(() => {
    if (checking || authenticated) return;
    let cancelled = false;
    const bridge = async () => {
      try {
        const session = await getSession();
        if (!session?.user || cancelled) return;
        const res = await fetch(apiUrl("/api/auth/google/sync"), { method: "POST" });
        if (res.ok && !cancelled) { setAuthenticated(true); window.location.reload(); }
      } catch {
        /* ยังไม่ล็อกอินด้วย Google — คงสถานะเดิม */
      }
    };
    void bridge();
    return () => { cancelled = true; };
  }, [checking, authenticated]);

  const startGoogleLogin = useCallback(() => {
    setIsLoading(true);
    void signIn("google", { callbackUrl: `/login/complete?next=${encodeURIComponent(pathname)}` });
  }, [pathname]);

  if (checking) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--navy)]" />
      </div>
    );
  }

  if (authenticated) return <>{children}</>;

  return (
    <div className="rounded-2xl border border-[var(--blue)] bg-white p-6 text-center shadow-sm">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--blue-light)]">
        <LockKeyhole className="h-8 w-8 text-[var(--navy)]" />
      </div>
      <h2 className="mt-4 text-lg font-semibold text-[var(--ink)]">เข้าสู่ระบบก่อนใช้งาน</h2>
      <p className="mt-2 text-sm text-[var(--muted)]">เนื้อหาด้านล่างจะแสดงหลังเข้าสู่ระบบด้วย Google (Gmail) หรือ LINE</p>

      <div className="mt-5 space-y-3">
        <button
          type="button"
          onClick={startGoogleLogin}
          disabled={isLoading}
          className="flex w-full items-center justify-center rounded-xl border border-[var(--line)] bg-white py-3.5 text-base font-medium text-[var(--ink)] hover:bg-[var(--paper)] disabled:opacity-60"
        >
          <GoogleIcon className="mr-2 h-5 w-5" />
          เข้าสู่ระบบด้วย Google
        </button>
        <a
          href={apiUrl(`/api/line-login?next=${encodeURIComponent(pathname)}`)}
          className="flex w-full items-center justify-center rounded-xl bg-green-500 py-3.5 text-base font-medium text-white hover:bg-green-600"
        >
          <svg className="mr-2 h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.5 2 2 5.8 2 10.4c0 2.8 1.5 5.3 3.8 7l-1 3.6 4.2-2.2c1 .3 2 .4 3 .4 5.5 0 10-3.8 10-8.4S17.5 2 12 2z" />
          </svg>
          เข้าสู่ระบบด้วย LINE
        </a>
      </div>
    </div>
  );
}
