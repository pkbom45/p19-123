import type { NextConfig } from "next";
import { BASE_PATH } from "./lib/api";

const nextConfig: NextConfig = {
  /** เสิร์ฟภายใต้ subpath — https://p19avenue.com/p19-123 (Next prefix Link/router/_next ให้เอง) */
  basePath: BASE_PATH,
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

