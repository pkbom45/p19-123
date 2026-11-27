/**
 * แทรก JSON-LD (Schema.org) ลงหน้าเว็บ — Google อ่านได้จาก <script type="application/ld+json">
 * ใช้เป็น server component (ไม่ต้อง "use client") จึงอยู่ใน HTML แรกที่เสิร์ฟ
 */
export function JsonLd({ data, id }: { data: unknown; id?: string }) {
  // กัน </script> หลุดจากข้อมูล (XSS ผ่าน JSON-LD)
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script id={id} type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
