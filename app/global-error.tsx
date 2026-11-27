"use client";

import { apiUrl } from "@/lib/api";

/**
 * Error boundary ระดับ root — แสดงเมื่อ error หลุดจากทุก layout
 * (ใช้ inline style เพราะ layout/globals.css จะไม่ถูกเรนเดอร์ในเคสนี้)
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="th">
      <body style={{ margin: 0, background: "#f7f8f5", color: "#19364a", fontFamily: '"Noto Sans Thai", Arial, sans-serif' }}>
        <main style={{ maxWidth: 520, margin: "0 auto", padding: "64px 20px", textAlign: "center" }}>
          <p style={{ fontSize: 13, letterSpacing: 1.4, color: "#75838b", margin: 0 }}>123 PICKLEBALL COURT</p>
          <h1 style={{ fontSize: 22, margin: "10px 0 6px" }}>เกิดข้อผิดพลาดบางอย่าง</h1>
          <p style={{ fontSize: 14, color: "#75838b", margin: 0 }}>
            ระบบบันทึกเหตุการณ์ไว้ให้ทีมงานแล้ว — ลองโหลดหน้าอีกครั้งได้เลย
          </p>
          {error?.digest && (
            <p style={{ fontSize: 12, color: "#9aa6ab", marginTop: 8 }}>รหัสอ้างอิง: {error.digest}</p>
          )}
          <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 20 }}>
            <button
              type="button"
              onClick={() => reset()}
              style={{ background: "#15334d", color: "#fff", border: 0, borderRadius: 10, padding: "10px 18px", fontSize: 14, fontWeight: 700, cursor: "pointer" }}
            >
              ลองอีกครั้ง
            </button>
            <a
              href={apiUrl("/")}
              style={{ background: "#e6f1f7", color: "#15334d", borderRadius: 10, padding: "10px 18px", fontSize: 14, fontWeight: 700, textDecoration: "none" }}
            >
              กลับหน้าหลัก
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
