"use client";

import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import { Search, ShoppingCart, Minus, Plus, Trash2, CreditCard, Banknote, Landmark, Receipt as ReceiptIcon, Printer, Eye, X } from "lucide-react";
import { api } from "@/components/admin/ui";

interface Prod { id: string; name: string; nameEn?: string | null; category: string; price: number; unit?: string; emoji?: string | null; isActive?: number }
interface Cat { id: string; label: string; emoji?: string | null; isActive?: number; sortOrder?: number }
interface Rcpt { id: string; code: string; no: number; subtotal: number; discount: number; total: number; method: string; received: number; change: number; itemCount: number; soldAt: string; items: { name: string; qty: number; price: number }[] }
interface Line { product: Prod; qty: number }

const thb = (n: number) => `฿${n.toLocaleString("th-TH")}`;
const btn: CSSProperties = { border: "1px solid var(--line)", background: "#fff", color: "var(--navy)" };
const btnPrimary: CSSProperties = { background: "var(--navy)", color: "#fff", border: "1px solid var(--navy)" };

export function PosShop() {
  const [products, setProducts] = useState<Prod[]>([]);
  const [cats, setCats] = useState<Cat[]>([]);
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [discType, setDiscType] = useState<"amount" | "percent">("amount");
  const [discVal, setDiscVal] = useState(0);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [receipt, setReceipt] = useState<Rcpt | null>(null);
  const [recent, setRecent] = useState<Rcpt[]>([]);

  const load = useCallback(async () => {
    const [p, c] = await Promise.all([
      api<{ items: Prod[] }>("shop-products").catch(() => ({ items: [] as Prod[] })),
      api<{ items: Cat[] }>("shop-categories").catch(() => ({ items: [] as Cat[] })),
    ]);
    setProducts((p.items || []).filter((x) => x.isActive !== 0));
    setCats((c.items || []).filter((x) => x.isActive !== 0).sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)));
    const r = await api<{ receipts: Rcpt[] }>("shop-receipts").catch(() => ({ receipts: [] as Rcpt[] }));
    setRecent((r.receipts || []).slice(0, 3));
  }, []);
  useEffect(() => { void load(); }, [load]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products
      .filter((p) => category === "all" || p.category === category)
      .filter((p) => !q || p.name.toLowerCase().includes(q) || (p.nameEn || "").toLowerCase().includes(q));
  }, [products, category, search]);

  const subtotal = lines.reduce((s, l) => s + l.product.price * l.qty, 0);
  const itemCount = lines.reduce((s, l) => s + l.qty, 0);
  const discount = discType === "percent" ? Math.round((subtotal * Math.min(discVal, 100)) / 100) : Math.min(discVal, subtotal);
  const total = Math.max(0, subtotal - discount);

  const add = (p: Prod) => setLines((prev) => { const f = prev.find((l) => l.product.id === p.id); return f ? prev.map((l) => (l.product.id === p.id ? { ...l, qty: l.qty + 1 } : l)) : [...prev, { product: p, qty: 1 }]; });
  const inc = (id: string) => setLines((prev) => prev.map((l) => (l.product.id === id ? { ...l, qty: l.qty + 1 } : l)));
  const dec = (id: string) => setLines((prev) => prev.flatMap((l) => (l.product.id !== id ? [l] : l.qty <= 1 ? [] : [{ ...l, qty: l.qty - 1 }])));
  const remove = (id: string) => setLines((prev) => prev.filter((l) => l.product.id !== id));
  const clear = () => { setLines([]); setDiscVal(0); setDiscType("amount"); };

  const pay = async ({ method, received }: { method: string; received: number }) => {
    try {
      const r = await api<{ receipt?: Rcpt } & Rcpt>("shop-receipts", { method: "POST", body: JSON.stringify({ items: lines.map((l) => ({ name: l.product.name, qty: l.qty, price: l.product.price })), discount, method, received }) });
      const rc = (r.receipt ?? r) as Rcpt;
      setCheckoutOpen(false);
      setReceipt({ id: rc.id ?? "", code: rc.code ?? "", no: rc.no ?? 0, subtotal, discount, total, method, received, change: Math.max(0, received - total), itemCount, soldAt: new Date().toISOString(), items: lines.map((l) => ({ name: l.product.name, qty: l.qty, price: l.product.price })) });
      clear();
      void load();
    } catch (e) { alert((e as Error).message); }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1">
              {[{ id: "all", label: "ทั้งหมด", emoji: "🛒" }, ...cats].map((c) => (
                <button key={c.id} type="button" onClick={() => setCategory(c.id)} className="rounded-lg px-3 py-1.5 text-sm font-medium" style={category === c.id ? btnPrimary : btn}>{c.emoji} {c.label}</button>
              ))}
            </div>
            <div className="relative sm:w-64">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2" style={{ color: "var(--muted)" }} />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ค้นหาสินค้า…" className="w-full rounded-lg py-2 pl-8 pr-3 text-sm" style={{ border: "1px solid var(--line)", background: "#fff", color: "var(--ink)" }} />
            </div>
          </div>
          {visible.length === 0 ? (
            <p className="rounded-lg border bg-white py-10 text-center" style={{ borderColor: "var(--line)", color: "var(--muted)" }}>ไม่พบสินค้า</p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {visible.map((p) => (
                <button key={p.id} type="button" onClick={() => add(p)} className="pos-product flex flex-col gap-1 rounded-xl p-3 text-left">
                  <span className="text-2xl leading-none">{p.emoji ?? "🛒"}</span>
                  <span className="text-sm font-medium leading-snug" style={{ color: "var(--ink)" }}>{p.name}</span>
                  <span className="mt-1 flex items-center justify-between">
                    <span className="text-sm font-bold" style={{ color: "var(--navy)" }}>{thb(p.price)}</span>
                    <span className="rounded px-1 text-[11px]" style={{ background: "var(--blue-light)", color: "var(--navy)" }}>+ เพิ่ม</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="flex flex-col gap-3 rounded-xl p-3" style={{ border: "1px solid var(--line)", background: "#fff" }}>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 font-semibold" style={{ color: "var(--navy)" }}><ShoppingCart className="h-4 w-4" /> ตะกร้า ({itemCount})</span>
            <button type="button" onClick={clear} disabled={lines.length === 0} className="text-xs" style={{ color: "var(--muted)" }}>ล้างตะกร้า</button>
          </div>
          {lines.length === 0 ? (
            <p className="py-8 text-center text-sm" style={{ color: "var(--muted)" }}>ยังไม่มีสินค้า — กดการ์ดเพื่อเพิ่ม</p>
          ) : (
            <div className="space-y-2">
              {lines.map((l) => (
                <div key={l.product.id} className="flex items-center gap-2 rounded-lg p-2" style={{ background: "var(--paper)" }}>
                  <span className="text-xl">{l.product.emoji ?? "🛒"}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium" style={{ color: "var(--ink)" }}>{l.product.name}</div>
                    <div className="text-[11px]" style={{ color: "var(--muted)" }}>{thb(l.product.price)} × {l.qty} = <b style={{ color: "var(--navy)" }}>{thb(l.product.price * l.qty)}</b></div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => dec(l.product.id)} className="flex h-6 w-6 items-center justify-center rounded" style={btn}><Minus className="h-3 w-3" /></button>
                    <span className="w-6 text-center text-sm">{l.qty}</span>
                    <button type="button" onClick={() => inc(l.product.id)} className="flex h-6 w-6 items-center justify-center rounded" style={btn}><Plus className="h-3 w-3" /></button>
                  </div>
                  <button type="button" onClick={() => remove(l.product.id)} className="flex h-6 w-6 items-center justify-center" style={{ color: "var(--muted)" }}><Trash2 className="h-3 w-3" /></button>
                </div>
              ))}
            </div>
          )}
          <div className="mt-auto space-y-2 border-t pt-3" style={{ borderColor: "var(--line)" }}>
            <div className="flex items-center justify-between text-sm"><span style={{ color: "var(--muted)" }}>รวมสินค้า</span><span style={{ color: "var(--ink)" }}>{thb(subtotal)}</span></div>
            <div className="flex items-center justify-between gap-2 text-sm">
              <span style={{ color: "var(--muted)" }}>ส่วนลด</span>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => setDiscType("amount")} className="h-7 w-8 rounded" style={discType === "amount" ? btnPrimary : btn}>฿</button>
                <button type="button" onClick={() => setDiscType("percent")} className="h-7 w-8 rounded" style={discType === "percent" ? btnPrimary : btn}>%</button>
                <input type="number" min={0} value={discVal || ""} onChange={(e) => setDiscVal(Math.max(0, Number(e.target.value) || 0))} className="h-7 w-16 rounded px-1 text-right text-sm" style={{ border: "1px solid var(--line)" }} />
              </div>
            </div>
            {discount > 0 && <div className="flex justify-between text-xs" style={{ color: "var(--muted)" }}><span>หักส่วนลด</span><span>-{thb(discount)}</span></div>}
            <div className="flex items-center justify-between text-base font-bold"><span style={{ color: "var(--ink)" }}>ยอดสุทธิ</span><span style={{ color: "var(--navy)" }}>{thb(total)}</span></div>
            <button type="button" disabled={lines.length === 0} onClick={() => setCheckoutOpen(true)} className="flex w-full items-center justify-center gap-1 rounded-lg py-2.5 font-medium disabled:opacity-50" style={btnPrimary}><CreditCard className="h-4 w-4" /> ชำระเงิน · {thb(total)}</button>
          </div>
        </section>
      </div>

      <section className="space-y-2 rounded-xl p-3" style={{ border: "1px solid var(--line)", background: "#fff" }}>
        <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: "var(--navy)" }}><ReceiptIcon className="h-4 w-4" /> บิลล่าสุด ({recent.length})</div>
        {recent.length === 0 ? (
          <p className="text-center text-[11px]" style={{ color: "var(--muted)" }}>ยังไม่มีบิล</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {recent.map((b) => (
              <div key={b.id} className="flex items-center justify-between rounded-lg p-2" style={{ background: "var(--paper)" }}>
                <div className="min-w-0">
                  <div className="text-sm font-medium" style={{ color: "var(--ink)" }}>{b.code}</div>
                  <div className="text-[11px]" style={{ color: "var(--muted)" }}>{b.itemCount} ชิ้น · {b.method === "cash" ? "เงินสด" : "โอน"} · {thb(b.total)}</div>
                </div>
                <div className="flex gap-1">
                  <button type="button" onClick={() => setReceipt(b)} className="flex h-7 w-7 items-center justify-center rounded" style={btn} aria-label="ดู"><Eye className="h-3.5 w-3.5" /></button>
                  <button type="button" onClick={() => { setReceipt(b); setTimeout(() => window.print(), 300); }} className="flex h-7 w-7 items-center justify-center rounded" style={btn} aria-label="พิมพ์"><Printer className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {checkoutOpen && <CheckoutModal total={total} itemCount={itemCount} onClose={() => setCheckoutOpen(false)} onConfirm={pay} />}
      {receipt && <ReceiptModal bill={receipt} onClose={() => setReceipt(null)} />}
    </div>
  );
}

function CheckoutModal({ total, itemCount, onClose, onConfirm }: { total: number; itemCount: number; onClose: () => void; onConfirm: (p: { method: string; received: number }) => void }) {
  const [method, setMethod] = useState<"cash" | "transfer">("cash");
  const [received, setReceived] = useState(0);
  const change = received - total;
  const canPay = method === "transfer" || received >= total;
  const quick = [...new Set([total, 500, 1000])].sort((a, b) => a - b);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.6)" }} onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl bg-white p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between"><h3 className="text-base font-bold" style={{ color: "var(--navy)" }}>ชำระเงิน · {itemCount} ชิ้น</h3><button onClick={onClose} style={{ color: "var(--muted)" }}><X className="h-5 w-5" /></button></div>
        <p className="mb-3 text-sm" style={{ color: "var(--muted)" }}>ยอดสุทธิ <b style={{ color: "var(--navy)" }}>{thb(total)}</b></p>
        <div className="mb-3 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setMethod("cash")} className="flex items-center justify-center gap-1 rounded-lg py-2 text-sm font-medium" style={method === "cash" ? btnPrimary : btn}><Banknote className="h-4 w-4" /> เงินสด</button>
          <button type="button" onClick={() => setMethod("transfer")} className="flex items-center justify-center gap-1 rounded-lg py-2 text-sm font-medium" style={method === "transfer" ? btnPrimary : btn}><Landmark className="h-4 w-4" /> โอน/QR</button>
        </div>
        {method === "cash" && (
          <div className="space-y-2">
            <div className="flex items-center justify-between"><span className="text-sm" style={{ color: "var(--muted)" }}>รับเงินมา</span><input type="number" min={0} value={received || ""} onChange={(e) => setReceived(Math.max(0, Number(e.target.value) || 0))} className="h-8 w-32 rounded px-2 text-right" style={{ border: "1px solid var(--line)" }} /></div>
            <div className="flex flex-wrap gap-1">{quick.map((v) => <button key={v} type="button" onClick={() => setReceived(v)} className="h-7 rounded px-2 text-xs" style={btn}>{thb(v)}</button>)}</div>
            <div className="flex items-center justify-between rounded-lg p-2 text-sm" style={{ background: change < 0 ? "#fef3c7" : "#e6f1f7", color: "var(--navy)" }}><span>{change < 0 ? "รับไม่พอ (ขาด)" : "เงินทอน"}</span><b>{thb(Math.abs(change))}</b></div>
          </div>
        )}
        <div className="mt-3 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm" style={btn}>ยกเลิก</button>
          <button type="button" disabled={!canPay} onClick={() => onConfirm({ method, received: method === "cash" ? received : total })} className="rounded-lg px-4 py-2 text-sm font-medium disabled:opacity-50" style={btnPrimary}>ยืนยันชำระเงิน</button>
        </div>
      </div>
    </div>
  );
}

function ReceiptModal({ bill, onClose }: { bill: Rcpt; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-auto p-4" style={{ background: "rgba(0,0,0,0.6)" }} onClick={onClose}>
      <div className="w-full max-w-sm rounded-2xl bg-white p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-2 flex items-center justify-between"><h3 className="text-sm font-bold" style={{ color: "var(--navy)" }}>ใบเสร็จ {bill.code}</h3><button onClick={onClose} style={{ color: "var(--muted)" }}><X className="h-5 w-5" /></button></div>
        <div className="receipt-print bg-white p-2" style={{ color: "#19364a" }}>
          <div className="text-center"><p className="text-base font-black" style={{ color: "#15334d" }}>123 Pickleball Court</p><p className="text-[11px]" style={{ color: "#75838b" }}>{new Date(bill.soldAt).toLocaleString("th-TH")}</p></div>
          <div className="my-2 space-y-1 border-y py-2 text-xs" style={{ borderColor: "#e4e8e8" }}>{bill.items.map((i, idx) => <div key={idx} className="flex justify-between"><span>{i.name} ×{i.qty}</span><span>{(i.price * i.qty).toLocaleString()}฿</span></div>)}</div>
          <div className="space-y-1 text-xs">
            <div className="flex justify-between"><span>ยอดรวม</span><span>{bill.subtotal.toLocaleString()}฿</span></div>
            {bill.discount > 0 && <div className="flex justify-between"><span>ส่วนลด</span><span>-{bill.discount.toLocaleString()}฿</span></div>}
            <div className="flex justify-between text-sm font-black" style={{ color: "#15334d" }}><span>รวมทั้งสิ้น</span><span>{bill.total.toLocaleString()}฿</span></div>
            {bill.method === "cash" && <div className="flex justify-between"><span>รับเงิน / ทอน</span><span>{(bill.received ?? 0).toLocaleString()} / {(bill.change ?? 0).toLocaleString()}</span></div>}
          </div>
          <p className="mt-2 text-center text-[10px]" style={{ color: "#9aa6ab" }}>ขอบคุณที่ใช้บริการ</p>
        </div>
        <div className="mt-3 flex justify-end gap-2"><button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm" style={btn}>ปิด</button><button type="button" onClick={() => window.print()} className="flex items-center gap-1 rounded-lg px-4 py-2 text-sm font-medium" style={btnPrimary}><Printer className="h-4 w-4" /> พิมพ์</button></div>
      </div>
    </div>
  );
}
