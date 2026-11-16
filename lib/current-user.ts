/**
 * Local identity for the public booking prototype (used when no account session is present).
 * Admin/member features use the real session via lib/require-admin.ts instead.
 */
const LOCAL_USER_ID = "local-user";

export function getUserId(): string {
  return LOCAL_USER_ID;
}
