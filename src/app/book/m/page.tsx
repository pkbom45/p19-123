"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { StepperHeader } from "@/components/booking/stepper-header";
import { StepLineLogin } from "@/components/booking/step-line-login";

/**
 * /book/m — Mobile booking (พอร์ตจาก p19-arena) ธีม p19-123
 * เฟส 1: entry + login (steps 2-4 กำลังพัฒนา)
 */
export default function MobileBookingPage() {
  const [step, setStep] = useState(1);

  return (
    <div className="min-h-screen" style={{ background: "var(--paper)" }}>
      <div className="mx-auto w-full max-w-2xl px-4 py-4 md:max-w-3xl md:px-6 md:py-8">
        <div className="mb-2">
          <Link
            href="/book"
            className="inline-flex items-center gap-1 text-sm hover:underline"
            style={{ color: "var(--muted)" }}
          >
            <ArrowLeft size={16} /> กลับหน้าเดสก์ท็อป
          </Link>
        </div>

        <StepperHeader step={step} onStepClick={(s) => { if (s < step) setStep(s); }} />

        <div className="mt-4">
          {step === 1 && <StepLineLogin onDone={() => setStep(2)} />}

          {step >= 2 && (
            <div
              className="rounded-2xl border bg-white p-10 text-center shadow-sm"
              style={{ borderColor: "var(--line)", color: "var(--muted)" }}
            >
              <p className="text-sm">ขั้นตอนเลือกสนาม / วัน / เวลา — กำลังพัฒนา (เฟสถัดไป)</p>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="mt-4 text-sm font-medium hover:underline"
                style={{ color: "var(--navy)" }}
              >
                ย้อนกลับ
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
