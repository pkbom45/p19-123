"use client";

import type { ButtonHTMLAttributes, CSSProperties, InputHTMLAttributes, ReactNode } from "react";

/** Colours taken from the host theme (p19-123 app/globals.css) */
export const C = {
  navy: "var(--navy)", navyDeep: "var(--navy-deep)", blue: "var(--blue)", blueLight: "var(--blue-light)",
  khaki: "var(--khaki)", ink: "var(--ink)", muted: "var(--muted)", line: "var(--line)", paper: "var(--paper)", green: "var(--green)",
};

export async function api<T = unknown>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/admin/${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || "เกิดข้อผิดพลาด");
  return data as T;
}

export function Card({ title, actions, children }: { title?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-xl border bg-white shadow-sm" style={{ borderColor: C.line }}>
      {(title || actions) && (
        <header className="flex items-center justify-between gap-3 border-b px-4 py-3" style={{ borderColor: C.line }}>
          <h2 className="text-sm font-bold" style={{ color: C.navy }}>{title}</h2>
          {actions}
        </header>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

export function Btn({ children, onClick, variant = "primary", type = "button", disabled, size = "md", ...rest }: {
  children: ReactNode; onClick?: () => void; variant?: "primary" | "soft" | "danger" | "ghost"; type?: "button" | "submit"; disabled?: boolean;
  /** "sm" = ปุ่มเล็ก สำหรับตารางที่ต้องการประหยัดพื้นที่ (ค่าเริ่มต้น "md" = ขนาดเดิม) */
  size?: "md" | "sm";
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "style" | "children" | "onClick" | "type" | "disabled">) {
  const styles: Record<string, CSSProperties> = {
    primary: { background: C.navy, color: "#fff" },
    soft: { background: C.blueLight, color: C.navy },
    danger: { background: "#dc2626", color: "#fff" },
    ghost: { background: "transparent", color: C.muted },
  };
  const sizes = { md: "px-3 py-1.5 text-xs", sm: "px-2 py-1" };
  // globals.css บังคับ .dash-content * เป็น 17px และ .dash-content .font-bold เป็น 18px
  // → ต้องใส่ขนาดผ่าน inline style เพื่อให้ปุ่ม "sm" เล็กลงจริง (utility class ถูกทับ)
  const sizeStyles: Record<"md" | "sm", CSSProperties> = {
    md: {},
    sm: { fontSize: 12, lineHeight: 1.2, padding: "4px 8px" },
  };
  return (
    <button {...rest} type={type} onClick={onClick} disabled={disabled}
      className={"rounded-lg font-bold transition-opacity hover:opacity-90 disabled:opacity-40 " + sizes[size]}
      style={{ ...styles[variant], ...sizeStyles[size] }}>{children}</button>
  );
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={"w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none " + (props.className || "")} style={{ borderColor: C.line, color: C.ink, ...props.style }} />;
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[11px] font-bold" style={{ color: C.muted }}>{label}</span>
      {children}
    </label>
  );
}

export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead><tr>{head.map((h) => <th key={h} className="whitespace-nowrap border-b px-3 py-2 font-bold" style={{ borderColor: C.line, color: C.muted }}>{h}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function Td({ children, className }: { children: ReactNode; className?: string }) {
  return <td className={"border-b px-3 py-2 align-middle " + (className || "")} style={{ borderColor: C.line, color: C.ink }}>{children}</td>;
}

export function Badge({ children, tone = "soft" }: { children: ReactNode; tone?: "soft" | "green" | "red" }) {
  const map: Record<string, CSSProperties> = {
    soft: { background: C.blueLight, color: C.navy },
    green: { background: "#dcfce7", color: "#166534" },
    red: { background: "#fee2e2", color: "#991b1b" },
  };
  return <span className="rounded-full px-2 py-0.5 text-[10px] font-bold" style={map[tone]}>{children}</span>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-xs" style={{ color: C.muted }}>{children}</p>;
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="rounded-xl border bg-white p-4" style={{ borderColor: C.line }}>
      <p className="text-[11px] font-bold" style={{ color: C.muted }}>{label}</p>
      <p className="mt-1 text-2xl font-black" style={{ color: C.navy }}>{value}</p>
      {hint && <p className="mt-0.5 text-[11px]" style={{ color: C.muted }}>{hint}</p>}
    </div>
  );
}
