import { requireAdmin } from "@/lib/auth";
import DashboardClient from "@/components/DashboardClient";

export const metadata = {
  title: "Dashboard Keuangan",
};

export default async function DashboardPage() {
  const user = await requireAdmin();
  return <DashboardClient printedBy={user.name} />;
}
