"use client";

import { useEffect, useState } from "react";
import { apiUrl, BASE_PATH } from "@/lib/api";

export default function LoginComplete() {
  const [error, setError] = useState("");
  useEffect(() => {
    const rawNext = new URLSearchParams(window.location.search).get("next") || "/dashboard";
    const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/dashboard";
    fetch(apiUrl("/api/auth/google/sync"), { method: "POST" })
      .then(async (r) => { const d = (await r.json().catch(() => ({}))) as { error?: string }; if (r.ok) window.location.href = `${BASE_PATH}${next}`; else setError(d.error || "เข้าสู่ระบบไม่สำเร็จ"); })
      .catch(() => setError("เข้าสู่ระบบไม่สำเร็จ"));
  }, []);
  return <div className="flex min-h-screen items-center justify-center text-sm">{error ? <p style={{ color: "#dc2626" }}>{error}</p> : <p>กำลังเข้าสู่ระบบ…</p>}</div>;
}
