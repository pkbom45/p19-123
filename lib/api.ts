/**
 * Helpers for building in-app URLs (client fetch / raw <a href>).
 * p19-123 ถูกเสิร์ฟที่ subpath /p19-123 ของ p19avenue.com — เปลี่ยนได้ผ่าน NEXT_PUBLIC_BASE_PATH
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? '/p19-123';

/** Prefix an internal path with the app base path, e.g. apiUrl('/api/courts'). */
export const apiUrl = (path: string) => `${BASE_PATH}${path}`;

/** Absolute URL for the current origin, e.g. absoluteUrl('/book'). */
export const absoluteUrl = (path: string) =>
  typeof window !== 'undefined' ? `${window.location.origin}${BASE_PATH}${path}` : `${BASE_PATH}${path}`;
