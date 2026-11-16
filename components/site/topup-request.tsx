"use client";

import { useRef, useState } from "react";
import { ArrowUpFromLine, Loader2 } from "lucide-react";
import { apiUrl } from "@/lib/api";

const QUICK = [100, 300, 500, 1000];
const MAX_BYTES = 4 * 1024 * 1024;

/** อ่านไฟล์รูป → data URL (ใช้ส่งสลิปให้เซิร์ฟเวอร์ตรวจกับ Slip2Go) */
function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("อ่านไฟล์ไม่สำเร็จ"));
    reader.readAsDataURL(file);
  });
}

/**
 * แจ้งเติมเงิน (ฝั่งลูกค้า) — กรอกยอด + แนบสลิป → POST /api/wallet/topups
 * เซิร์ฟเวอร์ตรวจสลิปกับ Slip2Go แล้วสร้างคำขอ (status=pending) ให้แอดมินอนุมัติที่ /dashboard/topups
 */
export function TopupRequest() {
  const [amount, setAmount] = useState<string>("");
  const [slipDataUrl, setSlipDataUrl] = useState<string>("");
  const [slipName, setSlipName] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);

  async function pickFile(file: File | null) {
    setError("");
    setDone("");
    if (!file) { setSlipDataUrl(""); setSlipName(""); return; }
    if (!/^image\/(jpeg|png)$/.test(file.type)) { setError("แนบสลิปเป็นรูป JPEG หรือ PNG"); return; }
    if (file.size > MAX_BYTES) { setError("ไฟล์ใหญ่เกิน 4 MB — ย่อรูปก่อนแนบ"); return; }
    try {
      setSlipDataUrl(await readAsDataUrl(file));
      setSlipName(file.name || "payment-slip");
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function submit() {
    setError("");
    setDone("");
    const value = Math.round(Number(amount));
    if (!value || value <= 0) { setError("ระบุยอดเงินที่ต้องการเติม"); return; }
    if (!slipDataUrl) { setError("แนบสลิปการโอนก่อนส่งคำขอ"); return; }
    setBusy(true);
    try {
      const res = await fetch(apiUrl("/api/wallet/topups"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: value, slipDataUrl, slipName }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(json.error || "ส่งคำขอไม่สำเร็จ");
      setDone(`ส่งคำขอเติม ${value.toLocaleString("th-TH")} บาท แล้ว — รอแอดมินตรวจสลิป`);
      setAmount("");
      setSlipDataUrl("");
      setSlipName("");
      if (fileRef.current) fileRef.current.value = "";
      window.dispatchEvent(new Event("topup:submitted"));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-4 rounded-2xl border border-[var(--line)] bg-white p-5">
      <h2 className="text-base font-bold text-[var(--navy)]">แจ้งเติมเงิน</h2>
      <p className="mt-1 text-xs text-[var(--muted)]">
        โอนเงินแล้วแนบสลิป — แอดมินจะตรวจและอนุมัติ ยอดจะเข้ากระเป๋าอัตโนมัติ
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        {QUICK.map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setAmount(String(v))}
            className="rounded-full px-3 py-1 text-xs font-bold"
            style={Number(amount) === v ? { background: "var(--navy)", color: "#fff" } : { background: "var(--blue-light)", color: "var(--navy)" }}
          >
            {v.toLocaleString("th-TH")} บาท
          </button>
        ))}
      </div>

      <label className="mt-3 flex flex-col gap-1">
        <span className="text-xs font-bold text-[var(--muted)]">ยอดที่โอน (บาท)</span>
        <input
          type="number"
          inputMode="numeric"
          min={1}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="100"
          aria-label="ยอดเงินที่ต้องการเติม"
          className="w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none"
          style={{ borderColor: "var(--line)", color: "var(--ink)" }}
        />
      </label>

      <label className="mt-3 flex flex-col gap-1">
        <span className="text-xs font-bold text-[var(--muted)]">สลิปการโอน (JPEG/PNG ไม่เกิน 4 MB)</span>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg"
          aria-label="แนบสลิปการโอน"
          onChange={(e) => void pickFile(e.target.files?.[0] ?? null)}
          className="w-full rounded-lg border bg-white px-3 py-2 text-xs"
          style={{ borderColor: "var(--line)", color: "var(--ink)" }}
        />
      </label>

      {slipDataUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={slipDataUrl} alt="ตัวอย่างสลิป" className="mt-2 max-h-48 w-full rounded-lg border object-contain" />
      )}

      {error && <p className="mt-2 text-xs" style={{ color: "#dc2626" }}>{error}</p>}
      {done && <p className="mt-2 text-xs font-bold" style={{ color: "var(--green)" }}>{done}</p>}

      <button
        type="button"
        onClick={() => void submit()}
        disabled={busy}
        className="mt-3 inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold disabled:opacity-50"
        style={{ background: "var(--navy)", color: "#fff" }}
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUpFromLine className="h-4 w-4" />}
        {busy ? "กำลังส่ง…" : "ส่งคำขอเติมเงิน"}
      </button>
    </section>
  );
}
