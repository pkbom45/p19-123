/**
 * Instrumentation (Next.js) — จุดเดียวที่รันตอนเซิร์ฟเวอร์เริ่มทำงาน
 * 1) ตรวจ environment variables + โฟลเดอร์ฐานข้อมูล (fail fast บน production)
 * 2) Error tracking hook: log error ทุกครั้งที่เกิดระหว่าง request เป็น JSON บรรทัดเดียว
 *    (พร้อมต่อกับบริการภายนอก เช่น Sentry/Datadog ได้โดยไม่ต้องแก้ที่อื่น)
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { validateEnv } = await import("./lib/env");
  const status = validateEnv();

  if (status.warnings.length) {
    console.warn(`[env] optional not set (${status.warnings.length}):\n - ${status.warnings.join("\n - ")}`);
  }
  if (!status.ok) {
    console.error(`[env] invalid (${status.errors.length}):\n - ${status.errors.join("\n - ")}`);
    if (process.env.NODE_ENV === "production") {
      throw new Error(`Environment validation failed: ${status.errors.join(" | ")}`);
    }
  } else {
    console.info("[env] validation passed");
  }
}

/** เรียกโดย Next ทุกครั้งที่มี error ระหว่าง request ฝั่งเซิร์ฟเวอร์ */
export function onRequestError(
  error: unknown,
  request: { path?: string; method?: string },
  context: { routerKind?: string; routePath?: string; routeType?: string },
) {
  const err = error as { message?: string; digest?: string; stack?: string };
  console.error(
    JSON.stringify({
      level: "error",
      source: "next-request",
      message: err?.message ?? String(error),
      digest: err?.digest ?? null,
      path: request?.path ?? null,
      method: request?.method ?? null,
      router: context?.routerKind ?? null,
      route: context?.routePath ?? null,
      routeType: context?.routeType ?? null,
      time: new Date().toISOString(),
    }),
  );
}
