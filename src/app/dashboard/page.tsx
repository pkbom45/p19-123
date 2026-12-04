import { redirect } from "next/navigation";

/** /dashboard → หน้าแรกของแดชบอร์ด (ภาพรวม) */
export default function DashboardIndex() {
  redirect("/dashboard/overview");
}
