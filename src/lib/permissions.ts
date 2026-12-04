/** Profile levels — the single source of truth for authorization. */
export type ProfileLevel = "user" | "admin" | "super_admin";

export interface ProfileLevelInfo {
  level: ProfileLevel;
  label: string;
  rank: number;
  desc: string;
  dashboard: boolean;
  adminApi: boolean;
  manageLevels: boolean;
}

export const PROFILE_LEVELS: ProfileLevelInfo[] = [
  { level: "user", label: "User", rank: 1, desc: "ใช้ได้แค่ home / booking (เข้า Dashboard ไม่ได้)", dashboard: false, adminApi: false, manageLevels: false },
  { level: "admin", label: "Admin", rank: 2, desc: "Dashboard + home booking", dashboard: true, adminApi: true, manageLevels: false },
  { level: "super_admin", label: "Super admin", rank: 3, desc: "ทุกอย่าง (all access) — เจ้าของงานเท่านั้น", dashboard: true, adminApi: true, manageLevels: true },
];

export const DEFAULT_PROFILE_LEVEL: ProfileLevel = "user";

/** Owner accounts are always super_admin (checked by name/email). */
export const SUPER_ADMIN_IDENTITIES: { names: string[]; emails: string[] } = {
  names: ["Bom@pannavith%089"],
  emails: ["thaitanic99@gmail.com"],
};

export function isProfileLevel(value: unknown): value is ProfileLevel {
  return typeof value === "string" && PROFILE_LEVELS.some((l) => l.level === value);
}

export function profileLevelInfo(level: string | null | undefined): ProfileLevelInfo {
  return PROFILE_LEVELS.find((l) => l.level === level) ?? PROFILE_LEVELS[0];
}

export function resolveProfileLevel(user: { level?: string | null; name?: string | null; email?: string | null }): ProfileLevel {
  const name = (user.name ?? "").trim().toLowerCase();
  const email = (user.email ?? "").trim().toLowerCase();
  if (name && SUPER_ADMIN_IDENTITIES.names.some((n) => n.trim().toLowerCase() === name)) return "super_admin";
  if (email && SUPER_ADMIN_IDENTITIES.emails.some((e) => e.trim().toLowerCase() === email)) return "super_admin";
  return isProfileLevel(user.level) ? user.level : DEFAULT_PROFILE_LEVEL;
}

export function canAccessDashboard(level: string | null | undefined): boolean {
  return profileLevelInfo(level).dashboard;
}

export function canUseAdminApi(level: string | null | undefined): boolean {
  return profileLevelInfo(level).adminApi;
}

export function canManageLevels(level: string | null | undefined): boolean {
  return profileLevelInfo(level).level === "super_admin";
}

export function canAssignLevel(actor: string | null | undefined, target: ProfileLevel): boolean {
  if (!canManageLevels(actor)) return false;
  return isProfileLevel(target);
}

export function canViewProfilePage(level: string | null | undefined): boolean {
  return profileLevelInfo(level).level === "super_admin";
}
