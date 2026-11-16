import { notFound } from "next/navigation";
import { isDashboardSection } from "@/components/admin/nav";
import { DashboardView } from "@/components/admin/DashboardView";

/** /dashboard/<section> — 1 section = 1 URL (overview, courts, bookings, …) */
export default async function DashboardSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (!isDashboardSection(section)) notFound();
  return <DashboardView section={section} />;
}
