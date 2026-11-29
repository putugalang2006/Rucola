import { requireAdmin } from "@/lib/auth";
import DashboardClient from "@/components/DashboardClient";

export const metadata = {
  title: "Dashboard Keuangan",
};

export default async function DashboardPage() {
  await requireAdmin();
  return <DashboardClient />;
}
