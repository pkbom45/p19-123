import type { MetadataRoute } from "next";
import { SITE } from "@/lib/seo";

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
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE_PATHS },
      {
        userAgent: ["OAI-SearchBot", "Claude-SearchBot", "PerplexityBot", "ChatGPT-User"],
        allow: "/",
        disallow: PRIVATE_PATHS,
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

