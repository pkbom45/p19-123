"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, Users } from "lucide-react";
import { api, Badge, Btn, C, Card, Empty, Input, Table, Td } from "./ui";

interface Member {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  level: string;
  google_id: string | null;
  google_name: string | null;
  line_user_id: string | null;
  line_display_name: string | null;
  created_at: string;
}

type LevelFilter = "all" | "admin" | "user";

/** ระดับที่เป็นแอดมิน (super_admin นับรวมด้วย เพื่อไม่ให้สถิติ admin/user เป็น 0 ทั้งคู่) */
const isAdminLevel = (level: string) => level === "admin" || level === "super_admin";

/** ป้ายสถานะช่องทางเชื่อมต่อ (Gmail / LINE) */
function Channel({ connected, detail }: { connected: boolean; detail?: string | null }) {
  return (
    <div className="flex flex-col gap-0.5">
      <Badge tone={connected ? "green" : "soft"}>{connected ? "เชื่อมต่อแล้ว" : "ยังไม่เชื่อมต่อ"}</Badge>
      {connected && detail && <span style={{ color: C.muted, fontSize: 11 }}>{detail}</span>}
    </div>
  );
}

/**
 * ผู้ใช้ (/dashboard/user) — จัดการระดับผู้ใช้ (admin / user) + ดูสถานะการเชื่อมต่อ Gmail / LINE
 * ข้อมูลจาก /api/admin/members (ตาราง users) · เปลี่ยนระดับผ่าน POST /api/admin/members/:id
 */
export function UsersPanel() {
  const [rows, setRows] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState<LevelFilter>("all");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows((await api<{ members: Member[] }>("members")).members);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  /** เปลี่ยนระดับผู้ใช้ — รองรับเฉพาะ admin / user ตามที่หน้านี้ใช้งาน */
  async function setLevel(id: string, level: string) {
    setError("");
    setNotice("");
    try {
      await api(`members/${id}`, { method: "POST", body: JSON.stringify({ level }) });
      setNotice(`เปลี่ยนระดับผู้ใช้เป็น ${level} แล้ว`);
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const stats = useMemo(
    () => ({
      total: rows.length,
      admin: rows.filter((r) => isAdminLevel(r.level)).length,
      user: rows.filter((r) => !isAdminLevel(r.level)).length,
      gmail: rows.filter((r) => !!r.google_id).length,
      line: rows.filter((r) => !!r.line_user_id).length,
    }),
    [rows],
  );

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows
      .filter((r) => levelFilter === "all" || (levelFilter === "admin" ? isAdminLevel(r.level) : !isAdminLevel(r.level)))
      .filter(
        (r) =>
          !q ||
          [r.name, r.email, r.phone, r.google_name, r.line_display_name]
            .filter(Boolean)
            .some((v) => String(v).toLowerCase().includes(q)),
      );
  }, [rows, levelFilter, search]);

  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <Users className="h-4 w-4" /> ผู้ใช้ ({rows.length})
        </span>
      }
      actions={
        <Btn size="sm" variant="soft" onClick={() => void load()} disabled={loading}>
          <RefreshCw className={"mr-1 h-3 w-3 " + (loading ? "animate-spin" : "")} /> รีเฟรช
        </Btn>
      }
    >
      {/* สรุประดับ + ช่องทางเชื่อมต่อ */}
      <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {[
          { label: "ทั้งหมด", value: stats.total },
          { label: "admin", value: stats.admin },
          { label: "user", value: stats.user },
          { label: "เชื่อม Gmail", value: stats.gmail },
          { label: "เชื่อม LINE", value: stats.line },
        ].map((s) => (
          <div key={s.label} className="rounded-lg border px-3 py-2" style={{ borderColor: C.line }}>
            <div style={{ color: C.muted, fontSize: 11, fontWeight: 700 }}>{s.label}</div>
            <div style={{ color: C.navy, fontSize: 20, fontWeight: 800, lineHeight: 1.2 }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* ตัวกรองระดับ + ค้นหา */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {([
          { key: "all", label: `ทั้งหมด (${stats.total})` },
          { key: "admin", label: `admin (${stats.admin})` },
          { key: "user", label: `user (${stats.user})` },
        ] as { key: LevelFilter; label: string }[]).map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setLevelFilter(f.key)}
            aria-pressed={levelFilter === f.key}
            className="rounded-full px-3 py-1"
            style={
              levelFilter === f.key
                ? { background: C.navy, color: "#fff", fontSize: 12, fontWeight: 700 }
                : { background: C.blueLight, color: C.navy, fontSize: 12, fontWeight: 700 }
            }
          >
            {f.label}
          </button>
        ))}
        <div style={{ minWidth: 200, flex: 1 }}>
          <Input
            aria-label="ค้นหาผู้ใช้"
            placeholder="ค้นหาชื่อ / อีเมล / เบอร์โทร…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {error && <p className="mb-2" style={{ color: "#dc2626" }}>{error}</p>}
      {notice && <p className="mb-2" style={{ color: C.green }}>{notice}</p>}

      {loading ? (
        <Empty>กำลังโหลดผู้ใช้…</Empty>
      ) : shown.length === 0 ? (
        <Empty>ไม่พบผู้ใช้ที่ตรงกับเงื่อนไข</Empty>
      ) : (
        <Table head={["ผู้ใช้", "ระดับ", "Gmail", "LINE", "เชื่อมต่อ", "สมัครเมื่อ"]}>
          {shown.map((m) => {
            const connections = (m.google_id ? 1 : 0) + (m.line_user_id ? 1 : 0);
            return (
              <tr key={m.id}>
                <Td>
                  <div style={{ fontWeight: 700 }}>{m.name ?? m.google_name ?? m.line_display_name ?? "-"}</div>
                  <div style={{ color: C.muted, fontSize: 11 }}>{m.email ?? m.phone ?? m.id.slice(0, 8)}</div>
                </Td>
                <Td>
                  <select
                    aria-label={`ระดับผู้ใช้ ${m.name ?? m.id}`}
                    value={m.level}
                    onChange={(e) => void setLevel(m.id, e.target.value)}
                    className="rounded border px-2 py-1"
                    style={{ borderColor: C.line, color: C.ink, fontSize: 12 }}
                  >
                    <option value="user">user</option>
                    <option value="admin">admin</option>
                    {/* ระดับอื่นที่มีอยู่จริง (เช่น super_admin) — แสดงไว้ไม่ให้กดลดสิทธิ์โดยไม่ตั้งใจ */}
                    {m.level !== "user" && m.level !== "admin" && (
                      <option value={m.level}>{m.level} (เดิม)</option>
                    )}
                  </select>
                </Td>
                <Td>
                  <Channel connected={!!m.google_id} detail={m.email ?? m.google_name} />
                </Td>
                <Td>
                  <Channel connected={!!m.line_user_id} detail={m.line_display_name} />
                </Td>
                <Td>
                  <Badge tone={connections === 2 ? "green" : connections === 1 ? "soft" : "red"}>
                    {connections}/2 ช่องทาง
                  </Badge>
                </Td>
                <Td>{(m.created_at ?? "").slice(0, 10) || "-"}</Td>
              </tr>
            );
          })}
        </Table>
      )}

      <p className="mt-3" style={{ color: C.muted }}>
        ระดับผู้ใช้: <b>admin</b> = เข้าแดชบอร์ดได้ · <b>user</b> = สมาชิกทั่วไป ·
        ช่องทางเชื่อมต่อมาจากการล็อกอินจริง (Gmail = Google Sign-in · LINE = LINE Login) — ไม่สามารถเชื่อมให้กันจากหน้านี้ได้
        ต้องให้ผู้ใช้ล็อกอินด้วยช่องทางนั้นก่อน
      </p>
    </Card>
  );
}
