"use client";

import { useEffect, useState } from "react";
import { signIn } from "next-auth/react";
import { Btn, C } from "@/components/admin/ui";
import { apiUrl, BASE_PATH } from "@/lib/api";

export default function LoginPage() {
  const [status, setStatus] = useState<{ google?: { configured: boolean }; line?: { configured: boolean } }>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => { fetch(apiUrl("/api/auth/status")).then((r) => r.json()).then(setStatus).catch(() => {}); }, []);

  async function devLogin() {
    setBusy(true);
    await fetch(apiUrl("/api/dev-login"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ level: "admin", name: "Dev Admin" }) });
    window.location.href = apiUrl("/dashboard");
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4" style={{ background: C.paper }}>
      <div className="w-full max-w-sm rounded-xl border bg-white p-6 shadow-sm" style={{ borderColor: C.line }}>
        <div className="mb-1 flex items-center gap-2">
          <span className="text-lg font-black" style={{ color: C.navy }}>123 Pickleball</span>
          <span className="rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: C.blueLight, color: C.navy }}>ADMIN</span>
        </div>
        <p className="mb-5 text-xs" style={{ color: C.muted }}>เข้าสู่ระบบเพื่อจัดการระบบ</p>
        <div className="flex flex-col gap-2">
          <button onClick={() => signIn("google", { callbackUrl: `${BASE_PATH}/login/complete` })} className="rounded-lg border px-4 py-2.5 text-sm font-bold" style={{ borderColor: C.line, color: C.ink }}>เข้าสู่ระบบด้วย Google (Gmail)</button>
          <a href={apiUrl("/api/line-login")} className="rounded-lg px-4 py-2.5 text-center text-sm font-bold text-white" style={{ background: "#06c755" }}>เข้าสู่ระบบด้วย LINE</a>
          <Btn variant="soft" onClick={devLogin} disabled={busy}>{busy ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่ระบบ (Dev)"}</Btn>
        </div>
        <p className="mt-4 text-[11px]" style={{ color: C.muted }}>Google: {status.google?.configured ? "พร้อมใช้งาน" : "ยังไม่ได้ตั้งค่า"} · LINE: {status.line?.configured ? "พร้อมใช้งาน" : "ยังไม่ได้ตั้งค่า"}</p>
      </div>
    </div>
  );
}
