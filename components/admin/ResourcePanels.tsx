"use client";

import { ResourceSection } from "@/components/admin/ResourceSection";
import { C } from "@/components/admin/ui";
import { THAI_DAYS } from "@/lib/thai-date";
import type { DashboardSection } from "@/components/admin/nav";

/** ตัวเลือกวัน 0 = อาทิตย์ … 6 = เสาร์ (ใช้ทั้งช่องกรอกและตัวกรอง) */
const DAY_OPTIONS = THAI_DAYS.map((label, value) => ({ value: String(value), label }));
const DAY_LABELS = Object.fromEntries(DAY_OPTIONS.map((d) => [d.value, d.label])) as Record<string, string>;

/** เนื้อหาของ section ที่เป็นตาราง CRUD ทั่วไป (ResourceSection) */
export function ResourcePanels({ section }: { section: DashboardSection }) {
  return (
    <>
      {section === "courts" && (
        <ResourceSection
          title="สนาม"
          endpoint="courts"
          fields={[
            { key: "name", label: "ชื่อสนาม" },
            { key: "description", label: "คำอธิบาย" },
            { key: "pricePerHour", label: "ราคา/ชม. (บาท)", type: "number" },
            { key: "sortOrder", label: "ลำดับ", type: "number" },
            { key: "isActive", label: "เปิดใช้งาน", type: "checkbox" },
          ]}
          columns={[
            { key: "name", label: "ชื่อ" },
            { key: "description", label: "คำอธิบาย" },
            { key: "pricePerHour", label: "ราคา/ชม." },
            { key: "isActive", label: "ใช้งาน", render: (r) => (r.isActive ? "ใช่" : "ไม่") },
          ]}
        />
      )}
      {section === "price-rules" && (
        <ResourceSection
          title="กฎราคา"
          endpoint="price-rules"
          fields={[
            { key: "name", label: "ชื่อกฎ" },
            { key: "days", label: "วัน (0=อา. 1=จ.)" },
            { key: "startTime", label: "เริ่ม" },
            { key: "endTime", label: "สิ้นสุด" },
            { key: "price", label: "ราคา (บาท)", type: "number" },
            { key: "sortOrder", label: "ลำดับ", type: "number" },
          ]}
          columns={[
            { key: "name", label: "ชื่อ" },
            { key: "days", label: "วัน" },
            { key: "startTime", label: "เริ่ม" },
            { key: "endTime", label: "สิ้นสุด" },
            { key: "price", label: "ราคา" },
          ]}
        />
      )}
      {section === "time-slots" && (
        <ResourceSection
          title="ช่วงเวลา"
          endpoint="time-slots"
          filterKey="dayOfWeek"
          filterPlaceholder="ทุกวัน"
          filterLabels={DAY_LABELS}
          fields={[
            { key: "startTime", label: "เริ่ม" },
            { key: "endTime", label: "สิ้นสุด" },
            { key: "dayOfWeek", label: "วัน", type: "select", options: DAY_OPTIONS },
            { key: "sortOrder", label: "ลำดับ", type: "number" },
            { key: "isActive", label: "เปิดใช้งาน", type: "checkbox" },
          ]}
          columns={[
            { key: "id", label: "id", render: (r) => <span style={{ color: C.muted, fontSize: 11 }}>{String(r.id ?? "")}</span> },
            { key: "dayOfWeek", label: "วัน", render: (r) => DAY_LABELS[String(r.dayOfWeek)] ?? String(r.dayOfWeek ?? "") },
            { key: "startTime", label: "เริ่ม" },
            { key: "endTime", label: "สิ้นสุด" },
            { key: "sortOrder", label: "ลำดับ" },
          ]}
        />
      )}
      {section === "equipment" && (
        <ResourceSection
          title="อุปกรณ์เช่า"
          endpoint="equipment"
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
      {section === "shop-categories" && (
        <ResourceSection
          title="หมวดสินค้า"
          endpoint="shop-categories"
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
    </>
  );
}
