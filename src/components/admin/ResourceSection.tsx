"use client";

import { useCallback, useEffect, useState } from "react";
import { api, Btn, C, Card, Empty, Field, Input, Table, Td } from "./ui";

export type FieldSpec = { key: string; label: string; type?: "text" | "number" | "checkbox" | "select"; options?: { value: string; label: string }[] };
export type ColumnSpec = { key: string; label: string; render?: (row: Record<string, unknown>) => React.ReactNode };

type Row = Record<string, unknown> & { id: string };

/** Generic CRUD table + form for a simple admin resource (courts, price rules, slots, equipment). */
export function ResourceSection({ title, endpoint, fields, columns, half = false, filterKey, filterPlaceholder = "ทั้งหมด", filterLabels, numbered = false, toggleField }: {
  title: string; endpoint: string; fields: FieldSpec[]; columns: ColumnSpec[]; half?: boolean;
  filterKey?: string; filterPlaceholder?: string;
  /** แปลงค่าฟิลด์ที่ใช้กรอง → ข้อความบนปุ่มกรอง (เช่น 0 → "อาทิตย์") */
  filterLabels?: Record<string, string>;
  /** แสดงคอลัมน์ "#" = ลำดับที่ของแถวที่กำลังแสดง (1, 2, 3, …) */
  numbered?: boolean;
  /** ชื่อฟิลด์ที่ใช้สลับเปิด/ปิดใช้งานในแถว (เช่น "isActive") — ไม่ส่ง = ไม่มีปุ่มสลับ */
  toggleField?: string;
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("");

  const load = useCallback(async () => {
    try { setRows((await api<{ items: Row[] }>(endpoint)).items); setError(""); }
    catch (e) { setError((e as Error).message); }
  }, [endpoint]);

  useEffect(() => { void load(); }, [load]);

  function reset() { setDraft({}); setEditing(null); setError(""); }

  async function save() {
    try {
      if (editing) await api(`${endpoint}/${editing}`, { method: "PUT", body: JSON.stringify(draft) });
      else await api(endpoint, { method: "POST", body: JSON.stringify(draft) });
      reset();
      await load();
    } catch (e) { setError((e as Error).message); }
  }

  async function remove(id: string) {
    if (!confirm("ยืนยันการลบรายการนี้?")) return;
    try { await api(`${endpoint}/${id}`, { method: "DELETE" }); await load(); }
    catch (e) { setError((e as Error).message); }
  }

  /** สลับเปิด/ปิดใช้งานแถวเดียว — PUT เฉพาะฟิลด์ toggleField */
  async function toggleRow(row: Row) {
    if (!toggleField) return;
    try {
      await api(`${endpoint}/${row.id}`, { method: "PUT", body: JSON.stringify({ [toggleField]: !row[toggleField] }) });
      await load();
    } catch (e) { setError((e as Error).message); }
  }

  function edit(row: Row) {
    const d: Record<string, unknown> = {};
    for (const f of fields) d[f.key] = row[f.key];
    setDraft(d);
    setEditing(row.id);
  }

  const filterValues = filterKey
    ? Array.from(new Set(rows.map((r) => String(r[filterKey] ?? "")).filter(Boolean)))
    : [];
  const shown = filter && filterKey
    ? rows.filter((r) => String(r[filterKey] ?? "") === filter)
    : rows;

  return (
    <div className={"grid gap-4 " + (half ? "lg:grid-cols-2" : "lg:grid-cols-[minmax(0,1fr)_320px]")}>
      <Card title={`${title} (${shown.length})`}>
        {filterKey && (
          <div className="mb-3 flex flex-wrap gap-1.5">
            {["", ...filterValues].map((value, i) => {
              const label = i === 0 ? filterPlaceholder : (filterLabels?.[value] ?? value);
              const active = filter === value;
              return (
                <button
                  key={`${i}-${value}`}
                  type="button"
                  onClick={() => setFilter(value)}
                  aria-pressed={active}
                  className="rounded-full px-3 py-1 text-xs font-bold transition-opacity hover:opacity-90"
                  style={active ? { background: "var(--navy)", color: "#fff" } : { background: "var(--blue-light)", color: "var(--navy)" }}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}
        {shown.length === 0 ? <Empty>ยังไม่มีข้อมูล</Empty> : (
          <Table head={[...(numbered ? ["#"] : []), ...columns.map((c) => c.label), ""]}>
            {shown.map((row, index) => (
              <tr key={row.id}>
                {numbered && <Td className="text-center">{index + 1}</Td>}
                {columns.map((c) => <Td key={c.key}>{c.render ? c.render(row) : String(row[c.key] ?? "")}</Td>)}
                <Td className="whitespace-nowrap text-right">
                  {toggleField && (
                    <>
                      <Btn size="sm" variant={row[toggleField] ? "soft" : "primary"} onClick={() => toggleRow(row)}>
                        {row[toggleField] ? "ปิดใช้งาน" : "เปิดใช้งาน"}
                      </Btn>{" "}
                    </>
                  )}
                  <Btn size="sm" variant="soft" onClick={() => edit(row)}>แก้ไข</Btn>{" "}
                  <Btn size="sm" variant="danger" onClick={() => remove(row.id)}>ลบ</Btn>
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Card title={editing ? "แก้ไขรายการ" : "เพิ่มรายการ"}>
        <div className="flex flex-col gap-3">
          {fields.map((f) => (
            <Field key={f.key} label={f.label}>
              {f.type === "checkbox" ? (
                <input type="checkbox" className="h-4 w-4" checked={!!draft[f.key]} onChange={(e) => setDraft({ ...draft, [f.key]: e.target.checked })} />
              ) : f.type === "select" ? (
                <select
                  aria-label={f.label}
                  value={String(draft[f.key] ?? "")}
                  onChange={(e) => {
                    const raw = e.target.value;
                    setDraft({ ...draft, [f.key]: raw === "" ? "" : Number.isNaN(Number(raw)) ? raw : Number(raw) });
                  }}
                  className="w-full rounded-lg border bg-white px-3 py-2"
                  style={{ borderColor: C.line, color: C.ink }}
                >
                  <option value="">— เลือก —</option>
                  {(f.options ?? []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              ) : (
                <Input type={f.type === "number" ? "number" : "text"} value={String(draft[f.key] ?? "")}
                  onChange={(e) => setDraft({ ...draft, [f.key]: f.type === "number" ? Number(e.target.value) : e.target.value })} />
              )}
            </Field>
          ))}
          {error && <p className="text-xs" style={{ color: "#dc2626" }}>{error}</p>}
          <div className="flex gap-2">
            <Btn onClick={save}>{editing ? "บันทึก" : "เพิ่ม"}</Btn>
            {editing && <Btn variant="ghost" onClick={reset}>ยกเลิก</Btn>}
          </div>
        </div>
      </Card>
    </div>
  );
}
