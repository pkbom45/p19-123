import { NextResponse, type NextRequest } from "next/server";

/**
 * Security HTTP headers — ใช้กับทุกหน้า (ยกเว้น static/_next/image เพื่อลด overhead)
 * - CSP: อนุญาตเฉพาะของตัวเอง + Google Fonts + รูป data/blob (QR/สลิป) และ https
 * - dev ต้องมี 'unsafe-eval' (React Refresh) — production ตัดออก
 */
const isDev = process.env.NODE_ENV !== "production";

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "connect-src 'self' https:",
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const securityHeaders: Record<string, string> = {
  "Content-Security-Policy": csp,
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
  "Cross-Origin-Opener-Policy": "same-origin",
  "X-DNS-Prefetch-Control": "on",
  "X-Permitted-Cross-Domain-Policies": "none",
};

export function middleware(request: NextRequest) {
  const response = NextResponse.next();
  for (const [key, value] of Object.entries(securityHeaders)) response.headers.set(key, value);
  // HSTS เฉพาะ production (ต้องเป็น HTTPS เท่านั้น ไม่งั้นเบราว์เซอร์อาจพังบน http)
  if (!isDev) response.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");

  // ออก guest id ให้ผู้เยี่ยมชมที่ยังไม่ล็อกอิน → ใช้แยกข้อมูลการจอง/สลิปต่อคน (แทน local-user เดิม)
  const hasSession = request.cookies.get("p19_customer_session")?.value;
  const hasGuest = request.cookies.get("p19_guest_id")?.value;
  if (!hasSession && !hasGuest) {
    response.cookies.set("p19_guest_id", crypto.randomUUID(), {
      httpOnly: true,
      secure: !isDev,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.svg|images/).*)"],
};
