import type { MetadataRoute } from "next";
import { SITE } from "@/lib/seo";

/**
 * /sitemap.xml — เฉพาะ URL จริงเท่านั้น
 * หมายเหตุ: ห้ามใส่ fragment (#about ฯลฯ) เพราะ Google ไม่นับเป็นหน้าแยก (แก้ตาม audit S1)
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [
    { url: `${SITE.url}/`, lastModified, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE.url}/book`, lastModified, changeFrequency: "daily", priority: 0.9 },
  ];
}

