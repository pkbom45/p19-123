"use client";

import { useEffect, useState } from "react";
import { api, Badge, Btn, C, Card, Empty, Table, Td } from "./ui";

type Product = { id: string; name: string; nameEn: string | null; category: string; price: number; unit: string; emoji: string | null; isActive: number };
type Receipt = { id: string; code: string; no: number; subtotal: number; discount: number; total: number; method: string; itemCount: number; soldAt: string; items: { name: string; qty: number; price: number }[] };

/** POS shop — tap products to build a cart, then check out to a receipt. */
export function PosPanel() {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [method, setMethod] = useState("cash");
  const [last, setLast] = useState<Receipt | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ items: Product[] }>("shop-products")
      .then((d) => setProducts(d.items.filter((p) => p.isActive)))
      .catch(() => {});
  }, []);

  const lines = Object.entries(cart)
    .map(([id, qty]) => { const p = products.find((x) => x.id === id); return p ? { id, name: p.name, price: p.price, qty } : null; })
    .filter((l): l is { id: string; name: string; price: number; qty: number } => !!l && l.qty > 0);
  const total = lines.reduce((s, l) => s + l.price * l.qty, 0);

  function add(id: string, d: number) { setCart({ ...cart, [id]: Math.max(0, (cart[id] ?? 0) + d) }); }

  async function checkout() {
    if (!lines.length) return;
    try {
      const r = await api<{ receipt: Receipt }>("shop-receipts", { method: "POST", body: JSON.stringify({ items: lines.map((l) => ({ name: l.name, qty: l.qty, price: l.price })), method, received: total }) });
      setLast(r.receipt); setCart({}); setError("");
    } catch (e) { setError((e as Error).message); }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <Card title={`สินค้า (${products.length})`}>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {products.map((p) => (
            <button key={p.id} onClick={() => add(p.id, 1)} className="pos-product flex flex-col items-start gap-1 rounded-lg p-3 text-left">
              <span className="text-xl">{p.emoji ?? "🛒"}</span>
              <span className="text-xs font-bold" style={{ color: C.ink }}>{p.name}</span>
              <span className="text-xs" style={{ color: C.navy }}>{p.price.toLocaleString()}฿</span>
            </button>
          ))}
        </div>
      </Card>
      <Card title="ตะกร้า" actions={last ? <Badge tone="green">{last.code}</Badge> : undefined}>
        {lines.length === 0 ? <Empty>ยังไม่มีรายการ</Empty> : (
          <div className="flex flex-col gap-2">
            {lines.map((l) => (
              <div key={l.id} className="flex items-center justify-between gap-2 text-xs" style={{ color: C.ink }}>
                <span className="min-w-0 flex-1 truncate">{l.name}</span>
                <Btn variant="soft" onClick={() => add(l.id, -1)}>−</Btn>
                <span className="w-6 text-center font-bold">{l.qty}</span>
                <Btn variant="soft" onClick={() => add(l.id, 1)}>+</Btn>
                <span className="w-14 text-right">{(l.price * l.qty).toLocaleString()}฿</span>
              </div>
            ))}
            <div className="mt-2 border-t pt-2 text-sm font-black" style={{ borderColor: C.line, color: C.navy }}>รวม {total.toLocaleString()}฿</div>
            <select value={method} onChange={(e) => setMethod(e.target.value)} className="rounded border px-2 py-1 text-xs" style={{ borderColor: C.line }}>
              <option value="cash">เงินสด</option><option value="transfer">โอน</option>
            </select>
            {error && <p className="text-xs" style={{ color: "#dc2626" }}>{error}</p>}
            <Btn onClick={checkout}>ชำระเงิน</Btn>
          </div>
        )}
      </Card>
    </div>
  );
}

/** Shop sales report — receipts list + today total. */
export function ReceiptsPanel() {
  const [rows, setRows] = useState<Receipt[]>([]);
  const [view, setView] = useState<Receipt | null>(null);
  useEffect(() => { api<{ receipts: Receipt[] }>("shop-receipts").then((d) => setRows(d.receipts)).catch(() => {}); }, []);
  const today = new Date().toISOString().slice(0, 10);
  const todayTotal = rows.filter((r) => r.soldAt.slice(0, 10) === today).reduce((s, r) => s + r.total, 0);
  return (
    <Card title={`ใบเสร็จ (${rows.length}) · วันนี้ ${todayTotal.toLocaleString()}฿`}>
      {rows.length === 0 ? <Empty>ยังไม่มีใบเสร็จ</Empty> : (
        <Table head={["เลขที่", "วันที่", "รายการ", "ยอด", "ช่องทาง", "ดู"]}>
          {rows.map((r) => (
            <tr key={r.id}>
              <Td>{r.code}</Td><Td>{r.soldAt.slice(0, 10)}</Td>
              <Td>{r.items.map((i) => `${i.name}×${i.qty}`).join(", ")}</Td>
              <Td>{r.total.toLocaleString()}฿</Td>
              <Td>{r.method === "cash" ? "เงินสด" : "โอน"}</Td>
              <Td className="text-right"><Btn variant="soft" onClick={() => setView(r)}>ใบเสร็จ</Btn></Td>
            </tr>
          ))}
        </Table>
      )}
      {view && <ReceiptDialog receipt={view} onClose={() => setView(null)} />}
    </Card>
  );
}

/** popup card ใบเสร็จ — แสดงรายละเอียดเป็นใบเสร็จ */
export function ReceiptDialog({ receipt, onClose }: { receipt: Receipt; onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.7)" }}
      onClick={onClose}
    >
      <div className="w-full max-w-sm rounded-2xl bg-white p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-bold" style={{ color: "#15334d" }}>ใบเสร็จ {receipt.code}</h3>
          <button type="button" onClick={onClose} aria-label="ปิด" style={{ color: "#75838b" }}>✕</button>
        </div>

        <div className="text-center">
          <p className="text-base font-black" style={{ color: "#15334d" }}>123 Pickleball Court</p>
          <p className="mb-2 text-[11px]" style={{ color: "#75838b" }}>
            {receipt.soldAt.slice(0, 10)} · {receipt.method === "cash" ? "เงินสด" : "โอน"}
          </p>
        </div>

        <div className="space-y-1 border-y py-2 text-xs" style={{ borderColor: "#e4e8e8", color: "#19364a" }}>
          {receipt.items.map((i, idx) => (
            <div key={idx} className="flex justify-between">
              <span>{i.name} ×{i.qty}</span>
              <span>{(i.price * i.qty).toLocaleString()}฿</span>
            </div>
          ))}
        </div>

        <div className="mt-2 space-y-1 text-xs" style={{ color: "#19364a" }}>
          <div className="flex justify-between"><span>ยอดรวม</span><span>{receipt.subtotal.toLocaleString()}฿</span></div>
          {receipt.discount > 0 && (
            <div className="flex justify-between"><span>ส่วนลด</span><span>-{receipt.discount.toLocaleString()}฿</span></div>
          )}
          <div className="flex justify-between text-sm font-black" style={{ color: "#15334d" }}>
            <span>รวมทั้งสิ้น</span><span>{receipt.total.toLocaleString()}฿</span>
          </div>
        </div>

        <p className="mt-3 text-center text-[10px]" style={{ color: "#9aa6ab" }}>ขอบคุณที่ใช้บริการ · GOOD GAMES</p>
      </div>
    </div>
  );
}

