/**
 * Helpers for building in-app URLs (client fetch / raw <a href>).
 * dev: BASE_PATH = '' (localhost:3000) · Docker production: '/p19-123' (https://p19avenue.com/p19-123)
 * ค่ามาจาก NEXT_PUBLIC_BASE_PATH (Dockerfile/compose ตั้งให้ build + runtime)
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

/** Prefix an internal path with the app base path, e.g. apiUrl('/api/courts'). */
export const apiUrl = (path: string) => `${BASE_PATH}${path}`;

/** Absolute URL for the current origin, e.g. absoluteUrl('/book'). */
export const absoluteUrl = (path: string) =>
  typeof window !== 'undefined' ? `${window.location.origin}${BASE_PATH}${path}` : `${BASE_PATH}${path}`;
