"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Barcode, Loader2, Printer, RefreshCw } from "lucide-react";
import { api, Btn, C, Card, Field, Input } from "./ui";
import { LabelSheet, SingleLabel, type LabelItem } from "./barcode/label-sheet";
import { LABEL_SPEC, LABEL_SPEC_TEXT, ROW_WIDTH_MM, SIDE_MARGIN_MM } from "./barcode/label-spec";
import { generateEan13, normalizeEan13 } from "@/lib/ean13";

interface ShopProductLite {
  id: string;
  name: string;
  price: number;
  barcode?: string | null;
}

type Source = "product" | "manual";
type QrMode = "code" | "full";
type CodeType = "ean" | "qr" | "both";

/** ตัวเลือก "รูปแบบที่พิมพ์" — ใช้ปุ่ม (ตรวจด้วย automation ได้ ต่างจาก dropdown) */
const MODE_OPTIONS: { value: CodeType; label: string }[] = [
  { value: "both", label: "ทั้งคู่ (1D + 2D)" },
  { value: "ean", label: "1D — EAN-13" },
  { value: "qr", label: "2D — QR" },
];

/** กล่องพรีวิวของฉลากเดี่ยว + ระยะขอบขั้นต่ำรอบด้าน (px) */
const SINGLE_PREVIEW_H = 260;
const PREVIEW_PAD = 18;

const selectClass = "w-full rounded-lg border bg-white px-2 py-1.5 outline-none";

/**
 * บาร์โค้ด (/dashboard/barcode) — ย้ายระบบเต็มจาก p19-arena (พอร์ต 3001) มาอยู่ในเมนู admin
 *  - EAN-13: encoder ในโปรเจกต์ (lib/ean13.ts) · QR 2D: ไลบรารี `qrcode` ที่มีอยู่แล้ว
 *  - ฉลากตามสเปกกระดาษ: 3.4 × 2.0 cm · 3 ดวง/แถว · gap 2 mm · กระดาษกว้าง 10.9 cm · core 1.5″
 *  - เลือกสินค้า → สุ่มบาร์โค้ดใหม่ (ไม่ซ้ำของเดิม) → บันทึกกลับเข้าสินค้า (PUT /api/admin/shop-products/:id)
 */
export function BarcodePanel() {
  const [products, setProducts] = useState<ShopProductLite[]>([]);
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState<Source>("manual");
  const [productId, setProductId] = useState("");
  const [manualCode, setManualCode] = useState("8851234567898");
  const [name, setName] = useState("เสื้อยืด P19 Dry-Fit (แขนสั้น)");
  const [price, setPrice] = useState<number>(390);
  const [copies, setCopies] = useState(3);
  const [qrMode, setQrMode] = useState<QrMode>("code");
  const [codeType, setCodeType] = useState<CodeType>("both");
  /** prefix 3 หลักสำหรับสุ่มบาร์โค้ดใหม่ (ค่าเริ่มต้น 885 = ไทย) */
  const [prefix, setPrefix] = useState("885");
  /** โหมด "เลือกจากสินค้า": ค่าบาร์โค้ดที่จะแสดงบนฉลาก/บันทึกกลับเข้าสินค้า (ยังไม่ save จนกว่าจะกดปุ่ม) */
  const [draftBarcode, setDraftBarcode] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  /** วัดความกว้างจริงของการ์ดตัวอย่าง + ความกว้างธรรมชาติของฉลาก (34 mm) เพื่อคิดอัตราสเกล */
  const singleCardRef = useRef<HTMLDivElement | null>(null);
  const previewContentRef = useRef<HTMLDivElement | null>(null);
  const [contentW, setContentW] = useState(0);
  const [labelNatW, setLabelNatW] = useState(0);
  const [labelNatH, setLabelNatH] = useState(0);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ items: ShopProductLite[] }>("shop-products");
      setProducts(data.items);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadProducts(); }, [loadProducts]);

  const selected = useMemo(() => products.find((p) => p.id === productId) || null, [products, productId]);
  /** ดึงค่าบาร์โค้ดปัจจุบันของสินค้ามาเป็น draft (รวมหลัง save/refresh) */
  useEffect(() => { setDraftBarcode(selected?.barcode || ""); }, [selected]);

  const rawCode = source === "product" ? draftBarcode : manualCode;
  const norm = useMemo(() => normalizeEan13(rawCode), [rawCode]);
  const labelName = source === "product" ? (selected?.name || "") : name;
  const labelPrice = source === "product" ? (selected?.price ?? 0) : price;

  const items: LabelItem[] = useMemo(() => {
    if (!norm.ok) return [];
    return Array.from({ length: copies }, () => ({
      code: norm.code,
      name: labelName,
      price: labelPrice,
      qrText: qrMode === "code" ? norm.code : `${norm.code}|${labelName}|${labelPrice}`,
      codeType,
    }));
  }, [norm, copies, labelName, labelPrice, qrMode, codeType]);

  /**
   * สเกลพรีวิว "ตัวอย่างเดี่ยว" เป็น 60% ของความกว้างเนื้อในการ์ด
   *  - วัดจากการ์ดจริงด้วย ResizeObserver (จอ/คอลัมน์เปลี่ยนแล้วยังตรง)
   *  - transform: scale ไม่กระทบ layout ของฉลาก (offsetWidth ยังเป็นขนาดจริง 34 mm) จึงไม่เกิด loop
   */
  useEffect(() => {
    const content = previewContentRef.current;
    if (!content) return;
    const sync = () => {
      const nextW = Math.round(content.clientWidth);
      setContentW((prev) => (prev === nextW ? prev : nextW));
      const label = singleCardRef.current?.querySelector('[data-slot="bc-label-single"]') as HTMLElement | null;
      const nextLabelW = label ? label.offsetWidth : 0;
      setLabelNatW((prev) => (prev === nextLabelW ? prev : nextLabelW));
      const nextLabelH = label ? label.offsetHeight : 0;
      setLabelNatH((prev) => (prev === nextLabelH ? prev : nextLabelH));
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(content);
    return () => ro.disconnect();
  }, [loading, norm.ok]);

  /** สเกลพรีวิว: ขยายให้ใหญ่ที่สุดโดยเหลือขอบเท่ากันรอบด้าน (ขั้นต่ำ PREVIEW_PAD · สูงสุด 2.8×) */
  const previewScale = useMemo(() => {
    if (!labelNatW || !labelNatH || !contentW) return 1;
    const maxW = Math.max(0, contentW - PREVIEW_PAD * 2);
    const maxH = Math.max(0, SINGLE_PREVIEW_H - PREVIEW_PAD * 2);
    return Math.min(maxW / labelNatW, maxH / labelNatH, 2.8) || 1;
  }, [contentW, labelNatW, labelNatH]);
  const previewW = labelNatW * previewScale;
  const previewH = labelNatH * previewScale;

  /** บาร์โค้ดทั้งหมดที่มีอยู่ในระบบ (ใช้กันไม่ให้สุ่มซ้ำ) */
  const existingBarcodes = useMemo(
    () => products.map((p) => p.barcode).filter((c): c is string => !!c),
    [products],
  );

  /** สุ่ม EAN-13 ใหม่จาก prefix ที่กำหนด (ยังไม่บันทึก จนกว่าจะกด "บันทึกใส่สินค้านี้") */
  function handleGenerateBarcode() {
    setError("");
    setNotice("");
    try {
      setDraftBarcode(generateEan13(existingBarcodes, prefix));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  /** บันทึกบาร์โค้ดในหน้าจอ (draft) ลงสินค้าที่เลือก — ถ้ามีค่าเดิมจะยืนยันก่อนแทนที่ */
  async function handleSaveBarcodeToProduct() {
    if (!selected) return;
    if (!norm.ok) {
      setError(norm.error || "บาร์โค้ดยังไม่ถูกต้อง");
      return;
    }
    const code = norm.code;
    if (selected.barcode && selected.barcode !== code) {
      const ok = window.confirm(
        `สินค้า "${selected.name}" มีบาร์โค้ดเดิม ${selected.barcode}\nยืนยันแทนที่ด้วย ${code} ?`,
      );
      if (!ok) return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await api(`shop-products/${selected.id}`, { method: "PUT", body: JSON.stringify({ barcode: code }) });
      setDraftBarcode(code);
      setNotice(`บันทึก ${code} → ${selected.name} แล้ว`);
      await loadProducts();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,6fr)_minmax(0,4fr)]">
      {/* ── คอลัมน์ซ้าย: สร้างบาร์โค้ด ── */}
      <div data-slot="gen-panel" className="flex min-w-0 flex-col gap-4">
        {/* สเปกกระดาษฉลากที่ใช้ */}
        <Card
          title={
            <span className="flex items-center gap-2">
              <Barcode className="h-4 w-4" /> barcode — EAN-13 + QR 2D
            </span>
          }
        >
          <div className="flex flex-col gap-1">
            <p style={{ color: C.muted }}>{LABEL_SPEC_TEXT}</p>
            <p style={{ color: C.muted }}>
              ความกว้างแถว = {LABEL_SPEC.perRow} × {LABEL_SPEC.labelWidthMm} mm + ({LABEL_SPEC.perRow} − 1) ×{" "}
              {LABEL_SPEC.gapMm} mm = <b>{ROW_WIDTH_MM} mm</b> · margin ข้างละ <b>{SIDE_MARGIN_MM} mm</b>
            </p>
          </div>
        </Card>

        {/* ข้อมูลบนฉลาก */}
        <Card title="ข้อมูลบนฉลาก">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="แหล่งข้อมูล">
              <select
                aria-label="แหล่งข้อมูล"
                value={source}
                onChange={(e) => { setSource(e.target.value as Source); setNotice(""); setError(""); }}
                className={selectClass}
                style={{ borderColor: C.line, color: C.ink }}
              >
                <option value="manual">กรอกเอง</option>
                <option value="product">เลือกจากสินค้าในร้าน</option>
              </select>
            </Field>

            {source === "product" ? (
              <Field label="สินค้า">
                <select
                  aria-label="สินค้า"
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  className={selectClass}
                  style={{ borderColor: C.line, color: C.ink }}
                >
                  <option value="">— เลือกสินค้า —</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}{p.barcode ? ` · ${p.barcode}` : " · (ไม่มีบาร์โค้ด)"}
                    </option>
                  ))}
                </select>
              </Field>
            ) : (
              <>
                <Field label="รหัส EAN-13 (12 หรือ 13 หลัก)">
                  <Input
                    id="bc-code"
                    aria-label="รหัสบาร์โค้ด"
                    inputMode="numeric"
                    value={manualCode}
                    onChange={(e) => setManualCode(e.target.value)}
                    placeholder="8851234567898"
                  />
                </Field>
                <Field label="ชื่อสินค้า (บนฉลาก)">
                  <Input
                    id="bc-name"
                    aria-label="ชื่อสินค้า"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="เสื้อยืด P19 Dry-Fit"
                  />
                </Field>
                <Field label="ราคา (บาท)">
                  <Input
                    id="bc-price"
                    aria-label="ราคา"
                    type="number"
                    min={0}
                    value={price}
                    onChange={(e) => setPrice(parseInt(e.target.value) || 0)}
                  />
                </Field>
              </>
            )}

            <Field label="จำนวนดวงที่พิมพ์">
              <select
                aria-label="จำนวนดวง"
                value={String(copies)}
                onChange={(e) => setCopies(Number(e.target.value))}
                className={selectClass}
                style={{ borderColor: C.line, color: C.ink }}
              >
                {[3, 6, 9, 12].map((n) => (
                  <option key={n} value={String(n)}>{n} ดวง ({n / LABEL_SPEC.perRow} แถว)</option>
                ))}
              </select>
            </Field>

            <Field label="รูปแบบที่พิมพ์">
              <div className="flex flex-wrap gap-2">
                {MODE_OPTIONS.map(({ value, label }) => (
                  <Btn
                    key={value}
                    size="sm"
                    data-slot="mode-btn"
                    data-mode={value}
                    variant={codeType === value ? "primary" : "soft"}
                    onClick={() => setCodeType(value)}
                  >
                    {label}
                  </Btn>
                ))}
              </div>
            </Field>

            <Field label="ข้อมูลใน QR">
              <select
                aria-label="ข้อมูลใน QR"
                value={qrMode}
                onChange={(e) => setQrMode(e.target.value as QrMode)}
                className={selectClass}
                style={{ borderColor: C.line, color: C.ink }}
              >
                <option value="code">รหัสบาร์โค้ด</option>
                <option value="full">รหัส + ชื่อ + ราคา</option>
              </select>
            </Field>
          </div>

          {/* ── โหมด "เลือกจากสินค้า": สุ่มบาร์โค้ดใหม่ + บันทึกกลับเข้าสินค้า ── */}
          {source === "product" && (
            <div
              data-slot="barcode-actions"
              className="mt-3 flex flex-col gap-2 rounded-lg border p-3"
              style={{ borderColor: C.line, background: C.paper }}
            >
              <div className="flex flex-wrap items-end gap-2">
                <Field label="prefix (3 หลัก)">
                  <Input
                    id="bc-prefix"
                    data-slot="prefix-input"
                    aria-label="prefix บาร์โค้ด"
                    value={prefix}
                    onChange={(e) => setPrefix(e.target.value.replace(/\D/g, "").slice(0, 3))}
                    placeholder="885"
                    style={{ width: 90 }}
                  />
                </Field>
                <Btn size="sm" variant="soft" data-slot="gen-barcode-btn" onClick={handleGenerateBarcode} disabled={!selected}>
                  <Barcode className="mr-1 h-3 w-3" /> สุ่มบาร์โค้ดใหม่
                </Btn>
                <Btn
                  size="sm"
                  data-slot="save-barcode-btn"
                  onClick={() => void handleSaveBarcodeToProduct()}
                  disabled={!selected || saving || !norm.ok}
                >
                  {saving ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <Printer className="mr-1 h-3 w-3" />}
                  {saving ? "กำลังบันทึก…" : "บันทึกใส่สินค้านี้"}
                </Btn>
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-1">
                <span style={{ color: C.muted }}>
                  บาร์โค้ดปัจจุบันในระบบ:{" "}
                  <b data-slot="current-barcode" style={{ color: C.ink }}>{selected?.barcode || "—"}</b>
                </span>
                <span style={{ color: C.muted }}>
                  ค่าที่จะใช้แสดง/บันทึก:{" "}
                  <b data-slot="draft-barcode" style={{ color: C.ink }}>{draftBarcode || "—"}</b>
                </span>
              </div>
              <p style={{ color: C.muted }}>
                กด “สุ่มบาร์โค้ดใหม่” เพื่อสร้างเลข EAN-13 (prefix + เลขสุ่ม + check digit ไม่ซ้ำกับที่มีอยู่) แล้วกด
                “บันทึกใส่สินค้านี้” เพื่อบันทึกลงสินค้าที่เลือก
                {selected?.barcode ? " — จะมีกล่องยืนยันก่อนแทนที่บาร์โค้ดเดิม" : ""}
              </p>
            </div>
          )}

          {norm.error && (
            <div
              className="mt-3 flex items-start gap-2 rounded-lg border p-2"
              style={{ borderColor: "#fcd34d", background: "#fffbeb", color: "#92400e" }}
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {norm.error}
                {source === "product" && !selected?.barcode
                  ? " — สินค้านี้ยังไม่มีบาร์โค้ด: กด “สุ่มบาร์โค้ดใหม่” ด้านบน หรือเปลี่ยนเป็นโหมด “กรอกเอง”"
                  : ""}
              </span>
            </div>
          )}

          {error && <p className="mt-2" style={{ color: "#dc2626" }}>{error}</p>}
          {notice && <p className="mt-2" style={{ color: C.green }}>{notice}</p>}

          {norm.ok && (
            <p className="mt-2" style={{ color: C.muted }}>
              EAN-13: <b data-slot="ean13-code" style={{ color: C.ink }}>{norm.code}</b>
              {rawCode.replace(/\D/g, "").length === 12 ? " (เติม check digit ให้แล้ว)" : ""}
            </p>
          )}
        </Card>
      </div>

      {/* ── คอลัมน์ขวา: preview ── */}
      <div data-slot="preview-panel" className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-4 lg:self-start">
        {/* preview เดี่ยว 1 ดวง */}
        <div ref={singleCardRef}>
          <Card title="ตัวอย่างเดี่ยว (1 ดวง)">
            <div
              ref={previewContentRef}
              data-slot="single-preview-wrap"
              style={{ height: SINGLE_PREVIEW_H }}
              className="flex w-full items-center justify-center"
            >
              {norm.ok ? (
                <div
                  data-slot="single-preview-scaler"
                  style={{ width: previewW, height: previewH }}
                  className="flex items-center justify-center"
                >
                  <div className="w-fit" style={{ transform: `scale(${previewScale})`, transformOrigin: "center center" }}>
                    <SingleLabel item={items[0]} />
                  </div>
                </div>
              ) : (
                <span style={{ color: C.muted }}>กรอกรหัสบาร์โค้ดเพื่อดูตัวอย่าง</span>
              )}
            </div>
          </Card>
        </div>

        {/* preview แผ่นก่อนพิมพ์ */}
        <Card
          title={
            <span>
              ตัวอย่างก่อนพิมพ์ ({LABEL_SPEC.perRow} ดวง/แถว · ขนาดจริง {LABEL_SPEC.labelWidthMm / 10} ×{" "}
              {LABEL_SPEC.labelHeightMm / 10} cm)
            </span>
          }
          actions={
            <span className="flex items-center gap-2">
              <Btn size="sm" variant="soft" onClick={() => void loadProducts()} disabled={loading}>
                <RefreshCw className={"mr-1 h-3 w-3 " + (loading ? "animate-spin" : "")} /> รีเฟรชสินค้า
              </Btn>
              <Btn size="sm" onClick={() => window.print()} disabled={!norm.ok}>
                <Printer className="mr-1 h-3 w-3" /> พิมพ์ฉลาก
              </Btn>
            </span>
          }
        >
          {norm.ok ? (
            <LabelSheet items={items} />
          ) : (
            <p style={{ color: C.muted }}>กรอกรหัสบาร์โค้ด (12 หรือ 13 หลัก) เพื่อดูตัวอย่างฉลาก</p>
          )}
          <p className="mt-3" style={{ color: C.muted }}>
            การพิมพ์: กด &quot;พิมพ์ฉลาก&quot; แล้วเลือกกระดาษ/ม้วนในไดรเวอร์เครื่องพิมพ์ (กว้าง{" "}
            {LABEL_SPEC.paperWidthMm / 10} cm) · หน้าตัวอย่างจะพิมพ์เฉพาะแผ่นฉลาก · EAN-13 = encoder ในโปรเจกต์ · QR =
            ไลบรารี qrcode ที่มีอยู่แล้ว
          </p>
        </Card>
      </div>
    </div>
  );
}

