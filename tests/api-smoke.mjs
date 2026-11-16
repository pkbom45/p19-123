// End-to-end smoke test for the local API.
// Start the app first (npm run dev / npm start), then:
//   node --experimental-strip-types tests/api-smoke.mjs
// Override the target with BASE_URL=http://host:port
import assert from "node:assert/strict";
import { quote } from "../lib/booking.ts";

const BASE = process.env.BASE_URL || "http://localhost:3000";
let checks = 0;
const ok = (name) => { checks++; console.log(`PASS ${name}`); };

async function call(path, body, extra = {}) {
  const headers = { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...extra };
  const res = await fetch(`${BASE}/api/${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const type = res.headers.get("content-type") || "";
  return { status: res.status, headers: res.headers, data: type.includes("application/json") ? await res.json() : new Uint8Array(await res.arrayBuffer()) };
}

async function upload(path, file) {
  const form = new FormData();
  form.set("file", file);
  const res = await fetch(`${BASE}/api/${path}`, { method: "POST", body: form });
  const type = res.headers.get("content-type") || "";
  return { status: res.status, headers: res.headers, data: type.includes("application/json") ? await res.json() : new Uint8Array(await res.arrayBuffer()) };
}

function dateInDays(days) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAeAAAAEYCAIAAAALd7K2AAAD9UlEQVR4nO3UMREAIBDAsPdvk50JARhgp0PuIqBTZ+0DQNB8LwDgyaABogwaIMqgAaIMGiDKoAGiDBogyqABogwaIMqgAaIMGiDKoAGiDBogyqABogwaIMqgAaIMGiDKoAGiDBogyqABogwaIMqgAaIMGiDKoAGiDBogyqABogwaIMqgAaIMGiDKoAGiDBogyqABogwaIMqgAaIMGiDKoAGiDBogyqABogwaIMqgAaIMGiDKoAGiDBogyqABogwaIMqgAaIMGiDKoAGiDBogyqABogwaIMqgAaIMGiDKoAGiDBogyqABogwaIMqgAaIMGiDKoAGiDBogyqABogwaIMqgAaIMGiDKoAGiDBogyqABogwaIMqgAaIMGiDKoAGiDBogyqABogwaIMqgAaIMGiDKoAGiDBogyqABogwaIMqgAaIMGiDKoAGiDBogyqABogwaIMqgAaIMGiDKoAGiDBogyqABogwaIMqgAaIMGiDKoAGiDBogyqABogwaIMqgAaIMGiDKoAGiDBogyqABogwaIMqgAaIMGiDKoAGiDBogyqABogwaIMqgAaIMGiDKoAGiDBogyqABogwaIMqgAaIMGiDKoAGiDBogyqABogwaIMqgAaIMGiDKoAGiDBogyqABogwaIMqgAaIMGiDKoAGiDBogyqABogwaIMqgAaIMGiDKoAGiDBogyqABogwaIOoCyKhWM0PGt0UAAAAASUVORK5CYII=", "base64");

try {
  const date = dateInDays(30);
  const config = (await call("config")).data.config;

  assert.equal((await call("profile", { name: "QA", phone: "123" })).status, 400);
  ok("invalid phone rejected");
  assert.equal((await call("profile", { name: "Prototype QA", phone: "0890000000" })).status, 200);
  ok("profile saved");
  assert.equal((await call("profile", { name: "QA", phone: "0890000000" }, { origin: "https://untrusted.example" })).status, 403);
  ok("cross-origin write rejected");

  const expected = quote(date, [16, 17], config);
  const created = await call("bookings", { date, court: 1, hours: [16, 17] });
  assert.equal(created.status, 201);
  assert.equal(created.data.subtotal, expected.subtotal);
  assert.equal(created.data.total, expected.total);
  const id = created.data.id;
  ok("server matches shared pricing (mixed rates + promo)");

  assert.equal((await call("bookings", { date, court: 1, hours: [16, 17] })).status, 409);
  ok("duplicate booking rejected");

  const slots = (await call(`availability?date=${date}`)).data.slots;
  assert.equal(slots.filter((s) => s.court === 1).length, 2);
  ok("booking reserves both hours");

  assert.equal((await upload(`bookings/${id}/slip`, new File([Buffer.from("not a slip")], "wrong.txt", { type: "text/plain" }))).status, 400);
  ok("invalid upload rejected");

  assert.equal((await upload(`bookings/${id}/slip`, new File([PNG], "example-slip.png", { type: "image/png" }))).status, 200);
  const state = await call("state");
  assert.equal(state.data.bookings.find((b) => b.id === id).status, "review");
  ok("slip upload sets status to review");

  const stored = await call(`slip/${id}`);
  assert.equal(stored.status, 200);
  assert.equal(stored.headers.get("content-type"), "image/png");
  assert.deepEqual(Buffer.from(stored.data), PNG);
  ok("stored slip round-trips");

  assert.equal((await upload(`bookings/${id}/slip`, new File([new Uint8Array(5 * 1024 * 1024 + 1)], "large.png", { type: "image/png" }))).status, 400);
  ok("oversized slip rejected");

  assert.equal((await call(`bookings/${id}/cancel`, {})).status, 200);
  const after = (await call(`availability?date=${date}`)).data.slots;
  assert.equal(after.filter((s) => s.court === 1).length, 0);
  ok("cancellation releases availability");

  assert.equal((await call("bookings", { date, court: 4, hours: [10, 12] })).status, 400);
  ok("non-contiguous booking rejected");

  console.log(`API smoke: ${checks}/${checks} checks passed`);
} catch (error) {
  console.error("SMOKE FAILED:", error.message);
  process.exit(1);
}
