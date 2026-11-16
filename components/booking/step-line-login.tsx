"use client";

import { useState } from "react";
import { Loader2, MessageCircle } from "lucide-react";
import { signIn } from "next-auth/react";
import { apiUrl } from "@/lib/api";

/** โลโก้ Google */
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

const NEXT = "/book/m";

/** ขั้นที่ 1: เข้าสู่ระบบ (Google / LINE) หรือข้าม — ธีม p19-123 */
export function StepLineLogin({ onDone }: { onDone: () => void }) {
  const [busy, setBusy] = useState(false);

  const loginLine = () => {
    setBusy(true);
    window.location.href = apiUrl(`/api/line-login?next=${encodeURIComponent(NEXT)}`);
  };

  const loginGoogle = () => {
    setBusy(true);
    void signIn("google", { callbackUrl: NEXT });
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border bg-white p-6 text-center shadow-sm" style={{ borderColor: "var(--blue)" }}>
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full" style={{ background: "var(--blue-light)" }}>
          <MessageCircle className="h-10 w-10" style={{ color: "var(--navy)" }} />
        </div>
        <h3 className="mt-4 text-lg font-semibold" style={{ color: "var(--navy)" }}>เข้าสู่ระบบ</h3>
        <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>
          เข้าสู่ระบบเพื่อยืนยันตัวตนและรับการแจ้งเตือนผ่าน LINE OA
          ของ 123 Pickleball Court
        </p>

        <div className="mt-5 space-y-3">
          <button
            type="button"
            onClick={loginGoogle}
            disabled={busy}
            style={{ background: "#fff", color: "var(--ink)", border: "1px solid var(--line)" }}
            className="flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-base font-medium transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <GoogleIcon className="h-5 w-5" />}
            เข้าสู่ระบบด้วย Google
          </button>

          <button
            type="button"
            onClick={loginLine}
            disabled={busy}
            style={{ background: "#06C755", color: "#fff" }}
            className="flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-base font-medium transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {busy ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2C6.5 2 2 5.8 2 10.4c0 2.8 1.5 5.3 3.8 7l-1 3.6 4.2-2.2c1 .3 2 .4 3 .4 5.5 0 10-3.8 10-8.4S17.5 2 12 2z" />
              </svg>
            )}
            เข้าสู่ระบบด้วย LINE
          </button>

          <button
            type="button"
            onClick={onDone}
            className="w-full rounded-xl py-2 text-sm font-medium hover:underline"
            style={{ color: "var(--muted)" }}
          >
            จองโดยไม่ต้องเข้าสู่ระบบ
          </button>
        </div>

        <p className="mt-4 text-xs" style={{ color: "var(--muted)" }}>
          การเข้าสู่ระบบจะช่วยให้ดูประวัติการจองและรับแจ้งเตือนเมื่อใกล้ถึงเวลาเล่น
        </p>
      </div>
    </div>
  );
}
