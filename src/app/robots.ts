import type { MetadataRoute } from "next";
import { SITE } from "@/lib/seo";
import { BASE_PATH } from "@/lib/api";

const PRIVATE_PATHS = ["/dashboard", "/member", "/ticket/", "/api/", "/login", "/zz-pos4"];

/**
 * /robots.txt
 * - ผู้เยี่ยมชมทั่วไป: เก็บหน้า public, ปิดหน้าแอดมิน/API/ข้อมูลส่วนตัว
 * - AI search/citation (OAI-SearchBot, Claude-SearchBot, PerplexityBot, ChatGPT-User): ให้เก็บได้
 *   → ร้านจะถูกอ้างอิงในคำตอบ AI search
 * - AI training (GPTBot, ClaudeBot, Google-Extended, CCBot, Bytespider, Applebot-Extended): ปิด
 *   หมายเหตุ: Google-Extended ไม่กระทบการติด index ใน Google Search
 *   (ถ้าเปลี่ยนนโยบาย ให้แก้รายการในไฟล์นี้เท่านั้น)
 */
export default function robots(): MetadataRoute.Robots {
  /** robots.txt ถูกเสิร์ฟที่ /p19-123/robots.txt — path ในไฟล์ต้องอ้างจาก root ของโดเมน จึงต้อง prefix basePath */
  const privatePaths = PRIVATE_PATHS.map((p) => `${BASE_PATH}${p}`);
  return {
    rules: [
      { userAgent: "*", allow: `${BASE_PATH}/`, disallow: privatePaths },
      {
        userAgent: ["OAI-SearchBot", "Claude-SearchBot", "PerplexityBot", "ChatGPT-User"],
        allow: `${BASE_PATH}/`,
        disallow: privatePaths,
      },
      {
        userAgent: ["GPTBot", "ClaudeBot", "Google-Extended", "CCBot", "Bytespider", "Applebot-Extended"],
        disallow: "/",
      },
    ],
    sitemap: `${SITE.url}/sitemap.xml`,
    host: SITE.url,
  };
}

