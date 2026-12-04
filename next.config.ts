import type { NextConfig } from "next";
import { BASE_PATH } from "./src/lib/api";

const nextConfig: NextConfig = {
  /** dev: ไม่มี basePath (localhost:3000) · Docker production: /p19-123 (https://p19avenue.com/p19-123) */
  basePath: BASE_PATH || undefined,
  /** dev เท่านั้น — อนุญาตเข้าผ่าน IP วง LAN (มือถือ/เครื่องอื่น) ไม่งั้น Next บล็อก _next/hmr + assets */
  allowedDevOrigins: ["10.1.255.95"],
  /** Docker: build แบบ standalone (คัดเฉพาะไฟล์ที่รันจริงลง image) */
  output: "standalone",
  /** ไม่ประกาศ X-Powered-By: Next.js */
  poweredByHeader: false,
  compress: true,
  reactStrictMode: true,
  images: {
    /** รูปจาก public/ → เสิร์ฟเป็น AVIF/WebP อัตโนมัติ (Core Web Vitals) */
    formats: ["image/avif", "image/webp"],
    deviceSizes: [360, 390, 640, 828, 1080, 1280, 1600, 1920],
    /** รูปโปรไฟล์จาก LINE / Google (ถ้าเรียกผ่าน next/image) */
    remotePatterns: [
      { protocol: "https", hostname: "profile.line-scdn.net" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
};

export default nextConfig;

