"use client";

import { useState } from "react";
import { Card, C } from "./ui";
import { ResourceSection } from "./ResourceSection";
import { ReceiptsPanel } from "./shop";

const TABS = [
  { key: "products", label: "สินค้า" },
  { key: "categories", label: "หมวดสินค้า" },
  { key: "equipment", label: "อุปกรณ์เช่า" },
  { key: "receipts", label: "ใบเสร็จ" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

/** ตั้งค่าร้าน POS — รวม สินค้า / หมวดสินค้า / อุปกรณ์ / ใบเสร็จ (แทนหน้า shop-products เดิม) */
export function ShopSettingPanel() {
  const [tab, setTab] = useState<TabKey>("products");

  return (
    <div className="flex flex-col gap-4">
      <Card title="ตั้งค่าร้าน POS">
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className="rounded-lg px-3 py-1.5 text-sm font-bold transition-opacity hover:opacity-90"
              style={tab === t.key ? { background: C.navy, color: "#fff" } : { background: C.blueLight, color: C.navy }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </Card>

      {tab === "products" && (
        <ResourceSection
          title="สินค้า"
          endpoint="shop-products"
          half
          filterKey="category"
          filterPlaceholder="ทุกหมวด"
          fields={[
            { key: "name", label: "ชื่อสินค้า" },
            { key: "nameEn", label: "ชื่อ (EN)" },
            { key: "category", label: "หมวด (id)" },
            { key: "price", label: "ราคาขาย", type: "number" },
            { key: "costPrice", label: "ราคาทุน", type: "number" },
            { key: "stockStart", label: "จำนวนเริ่มต้น (ติดลบได้)", type: "number" },
            { key: "unit", label: "หน่วย" },
            { key: "emoji", label: "Emoji" },
            { key: "sortOrder", label: "ลำดับ", type: "number" },
            { key: "isActive", label: "เปิดใช้งาน", type: "checkbox" },
          ]}
          numbered
          toggleField="isActive"
          columns={[
            { key: "name", label: "ชื่อ" },
            { key: "category", label: "หมวด" },
            { key: "price", label: "ราคาขาย" },
            { key: "soldQty", label: "จำนวนขาย" },
            {
              key: "stockLeft",
              label: "สต็อก",
              render: (r) => {
                const stock = Number(r.stockLeft ?? 0)
                return <span className="font-bold" style={stock < 0 ? { color: "#dc2626" } : undefined}>{stock}</span>
              },
            },
          ]}
        />
      )}

      {tab === "categories" && (
        <ResourceSection
          title="หมวดสินค้า"
          endpoint="shop-categories"
          half
          fields={[
            { key: "id", label: "id (เช่น cloth)" },
            { key: "label", label: "ชื่อหมวด" },
            { key: "labelEn", label: "ชื่อ (EN)" },
            { key: "emoji", label: "Emoji" },
            { key: "sortOrder", label: "ลำดับ", type: "number" },
            { key: "isActive", label: "เปิดใช้งาน", type: "checkbox" },
          ]}
          columns={[
            { key: "id", label: "id" },
            { key: "label", label: "ชื่อ" },
            { key: "emoji", label: "Emoji" },
            { key: "sortOrder", label: "ลำดับ" },
          ]}
        />
      )}

      {tab === "equipment" && (
        <ResourceSection
          title="อุปกรณ์เช่า"
          endpoint="equipment"
          half
          fields={[
            { key: "name", label: "ชื่อ" },
            { key: "nameEn", label: "ชื่อ (EN)" },
            { key: "pricePerUnit", label: "ราคา/หน่วย", type: "number" },
            { key: "sortOrder", label: "ลำดับ", type: "number" },
            { key: "isActive", label: "เปิดใช้งาน", type: "checkbox" },
          ]}
          columns={[
            { key: "name", label: "ชื่อ" },
            { key: "nameEn", label: "EN" },
            { key: "pricePerUnit", label: "ราคา" },
            { key: "isActive", label: "ใช้งาน", render: (r) => (r.isActive ? "ใช่" : "ไม่") },
          ]}
        />
      )}

      {tab === "receipts" && <ReceiptsPanel />}
    </div>
  );
}
