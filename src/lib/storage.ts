import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

/** Local filesystem replacement for the previous object store (Cloudflare R2). */
const ROOT = join(process.cwd(), "data", "slips");

const EXTENSION_BY_TYPE: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "application/pdf": ".pdf",
};

const TYPE_BY_EXTENSION: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".pdf": "application/pdf",
};

function resolveKey(key: string): string {
  if (key.includes("..")) throw new Error("invalid storage key");
  return join(ROOT, key);
}

/** Store bytes under `key`, returning the stored key (with a type extension). */
export function put(key: string, bytes: Uint8Array, contentType: string): string {
  const storedKey = key + (EXTENSION_BY_TYPE[contentType] ?? ".bin");
  const file = resolveKey(storedKey);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, bytes);
  return storedKey;
}

/** Read stored bytes plus the content type derived from the key extension. */
export function get(key: string): { body: Uint8Array<ArrayBuffer>; contentType: string } | null {
  const file = resolveKey(key);
  if (!existsSync(file)) return null;
  const extension = key.slice(key.lastIndexOf(".")).toLowerCase();
  return {
    body: Uint8Array.from(readFileSync(file)),
    contentType: TYPE_BY_EXTENSION[extension] ?? "application/octet-stream",
  };
}

export function del(key: string): void {
  const file = resolveKey(key);
  if (existsSync(file)) rmSync(file);
}
