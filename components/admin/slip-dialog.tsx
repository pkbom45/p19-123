"use client";

import { useState } from "react";
import { X } from "lucide-react";

/**
 * popup card แสดงสลิป — รองรับทั้งรูปภาพ และ PDF (fallback iframe)
 * ใช้ทั่ว dashboard (สลิปการจอง / สลิปเติมเงิน)
 */
export function SlipDialog({ src, title, onClose }: { src: string | null; title?: string; onClose: () => void }) {
  const [err, setErr] = useState(false);
  if (!src) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.7)" }}
      onClick={onClose}
    >
      <div className="w-full max-w-lg rounded-2xl bg-white p-3 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-bold" style={{ color: "#15334d" }}>{title ?? "สลิป"}</h3>
          <button type="button" onClick={onClose} aria-label="ปิด" style={{ color: "#75838b" }}>
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="max-h-[75vh] overflow-auto">
          {err ? (
            <iframe src={src} title="สลิป" className="h-[70vh] w-full rounded" />
          ) : (
            <img src={src} alt="สลิป" className="mx-auto max-w-full rounded" onError={() => setErr(true)} />
          )}
        </div>
      </div>
    </div>
  );
}
