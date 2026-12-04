"use client";

import { Check } from "lucide-react";

const STEPS = [
  { label: "เข้าสู่ระบบ LINE", short: "LINE" },
  { label: "เลือกวัน สนาม และเวลา", short: "จองสนาม" },
  { label: "สรุปรายการ", short: "สรุป" },
  { label: "ยืนยันการจอง", short: "ยืนยัน" },
];

/** แถบขั้นตอน (mobile booking) — ธีม p19-123 (navy/blue) */
export function StepperHeader({
  step,
  onStepClick,
}: {
  step: number;
  onStepClick?: (s: number) => void;
}) {
  const currentStep = Math.min(step, STEPS.length);

  return (
    <div className="flex items-center justify-between px-2 py-3">
      {STEPS.map((s, i) => {
        const n = i + 1;
        const done = currentStep > n;
        const current = currentStep === n;
        const clickable = n < currentStep;
        return (
          <div key={i} className="flex items-center">
            <button
              type="button"
              disabled={!clickable}
              onClick={() => clickable && onStepClick?.(n)}
              className="flex flex-col items-center"
              style={{ cursor: clickable ? "pointer" : "default" }}
              aria-label={s.label}
            >
              <span
                className="flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium transition-all"
                style={
                  done || current
                    ? {
                        background: "var(--navy)",
                        color: "#fff",
                        boxShadow: current ? "0 0 0 4px var(--blue-light)" : undefined,
                      }
                    : { background: "var(--blue-light)", color: "var(--muted)" }
                }
              >
                {done ? <Check className="h-4 w-4" /> : n}
              </span>
              <span
                className="mt-1.5 text-[11px] font-medium"
                style={{ color: done || current ? "var(--navy)" : "var(--muted)" }}
              >
                {s.short}
              </span>
            </button>
            {i < STEPS.length - 1 && (
              <span
                className="mx-1 mb-4 h-0.5 w-6 sm:w-8 lg:w-10"
                style={{ background: done ? "var(--navy)" : "var(--blue-light)" }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
