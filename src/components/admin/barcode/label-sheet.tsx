'use client'

import type { CSSProperties } from 'react'
import { Ean13Svg } from './ean13-svg'
import { QrSvg } from './qr-svg'
import { LABEL_SPEC, SIDE_MARGIN_MM, sheetHeightMm } from './label-spec'

export interface LabelItem {
  code: string
  name?: string
  price?: number
  qrText?: string
  /** รูปแบบที่พิมพ์บนฉลาก: 1D (EAN-13) · 2D (QR) · ทั้งคู่ */
  codeType?: 'ean' | 'qr' | 'both'
}

/**
 * globals.css ของโปรเจกต์นี้บังคับ `.dash-content *` เป็น 17px (และ .font-bold เป็น 18px)
 * ซึ่งทับ utility class ของ Tailwind → ขนาดตัวอักษรบนฉลากจึงล็อกด้วย inline style หน่วย mm
 */
const titleCss = (mm: number, center = false): CSSProperties => ({
  fontSize: `${mm}mm`,
  // ภาษาไทยมีสระบน/วรรณยุกต์ — ต้องเผื่อ line-height ไม่งั้นสระบนถูกตัด (overflow: hidden ของฉลาก)
  lineHeight: 1.45,
  fontWeight: 600,
  textAlign: center ? 'center' : 'left',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
})
const priceCss = (mm: number): CSSProperties => ({
  fontSize: `${mm}mm`,
  lineHeight: 1.15,
  fontWeight: 700,
  fontVariantNumeric: 'tabular-nums',
})

/** 1 ดวง — ขนาดจริง 34 × 20 mm · เนื้อหาตาม codeType (slot: bc-cell = ในแผ่น, bc-label-single = preview เดี่ยว) */
function Label({ item, slot }: { item: LabelItem; slot: string }) {
  const type = item.codeType || 'both'
  const priceText = item.price != null ? `฿${item.price.toLocaleString('th-TH')}` : ''
  return (
    <div
      data-slot={slot}
      style={{ width: `${LABEL_SPEC.labelWidthMm}mm`, height: `${LABEL_SPEC.labelHeightMm}mm` }}
      className="flex shrink-0 gap-[0.8mm] overflow-hidden border border-dashed border-neutral-300 bg-white p-[0.9mm] text-black"
    >
      {type === 'qr' ? (
        <div className="flex min-w-0 flex-1 flex-col gap-[0.4mm]">
          <div data-slot="bc-title" style={titleCss(2.2, true)}>{item.name || '—'}</div>
          <div data-slot="bc-bottom" className="grid flex-1 grid-cols-2 items-center gap-[0.8mm]">
            <QrSvg text={item.qrText || item.code} className="mx-auto h-[9.2mm] w-[9.2mm]" />
            <div data-slot="bc-price" className="mx-auto w-fit text-center" style={priceCss(3)}>{priceText}</div>
          </div>
        </div>
      ) : type === 'ean' ? (
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-[0.3mm]">
          <div data-slot="bc-title" style={titleCss(2.3)}>{item.name || '—'}</div>
          <div className="mx-auto" style={{ width: `${LABEL_SPEC.labelWidthMm * 0.88}mm` }}>
            <Ean13Svg code={item.code} className="h-[9.6mm] w-full" />
          </div>
          <div className="flex items-center justify-between gap-[1mm]">
            <span data-slot="bc-price" style={priceCss(2.4)}>{priceText}</span>
          </div>
        </div>
      ) : (
        <>
          <div className="flex min-w-0 flex-1 flex-col justify-between gap-[0.3mm]">
            <div data-slot="bc-title" style={titleCss(2.3)}>{item.name || '—'}</div>
            <Ean13Svg code={item.code} className="h-[8mm] w-full" />
            <div className="flex items-center justify-between gap-[1mm]">
              <span data-slot="bc-price" style={priceCss(2.4)}>{priceText}</span>
            </div>
          </div>
          <QrSvg text={item.qrText || item.code} className="my-auto h-[8.5mm] w-[8.5mm] shrink-0" />
        </>
      )}
    </div>
  )
}

/** ฉลากเดี่ยว 1 ดวง (ใช้ใน preview คอลัมน์ขวา) */
export function SingleLabel({ item }: { item: LabelItem }) {
  return <Label item={item} slot="bc-label-single" />
}

/**
 * แผ่นฉลาก — จัด 3 ดวง/แถว (gap 2 mm) บนกระดาษกว้าง 10.9 cm
 *  - บนจอ: กว้างจริง 109 mm แต่ถ้าจอเล็กกว่าจะเลื่อนแนวนอนได้ (ไม่ทำให้หน้าเว็บล้น)
 *  - ตอนพิมพ์: ใช้ @page ขนาด 109 mm × (จำนวนแถว) และซ่อนทุกอย่างที่ไม่ใช่แผ่นฉลาก
 */
export function LabelSheet({ items, className }: { items: LabelItem[]; className?: string }) {
  const rows = Math.max(1, Math.ceil(items.length / LABEL_SPEC.perRow))
  const pageHeightMm = sheetHeightMm(rows)

  return (
    <div className={`w-full overflow-x-auto ${className || ''}`}>
      <style>{`
        @page { size: ${LABEL_SPEC.paperWidthMm}mm ${pageHeightMm}mm; margin: 0; }
        [data-slot="qr-image"] > svg { width: 100%; height: 100%; display: block; }
        @media print {
          body * { visibility: hidden !important; }
          [data-slot="bc-sheet"], [data-slot="bc-sheet"] * { visibility: visible !important; }
          [data-slot="bc-sheet"] { position: absolute; left: 0; top: 0; }
          [data-slot="bc-cell"] { border-color: transparent !important; }
        }
      `}</style>
      <div
        data-slot="bc-sheet"
        style={{
          width: `${LABEL_SPEC.paperWidthMm}mm`,
          paddingLeft: `${SIDE_MARGIN_MM}mm`,
          paddingRight: `${SIDE_MARGIN_MM}mm`,
          rowGap: `${LABEL_SPEC.gapMm}mm`,
          columnGap: `${LABEL_SPEC.gapMm}mm`,
        }}
        className="flex flex-wrap bg-white"
      >
        {items.map((item, i) => (
          <Label key={i} item={item} slot="bc-cell" />
        ))}
      </div>
    </div>
  )
}
