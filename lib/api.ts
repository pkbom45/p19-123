/**
 * Helpers for building in-app URLs (client fetch / raw <a href>).
 * p19-123 is served at the site root, so BASE_PATH is empty unless NEXT_PUBLIC_BASE_PATH is set.
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

/** Prefix an internal path with the app base path, e.g. apiUrl('/api/courts'). */
export const apiUrl = (path: string) => `${BASE_PATH}${path}`;

/** Absolute URL for the current origin, e.g. absoluteUrl('/book'). */
export const absoluteUrl = (path: string) =>
  typeof window !== 'undefined' ? `${window.location.origin}${BASE_PATH}${path}` : `${BASE_PATH}${path}`;
