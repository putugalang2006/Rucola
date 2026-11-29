import { requireRole } from "@/lib/auth";
import TransaksiClient from "@/components/TransaksiClient";

export const metadata = {
  title: "Riwayat Transaksi",
};

export default async function TransaksiPage() {
  const user = await requireRole("ADMIN", "STAFF");
  return <TransaksiClient isAdmin={user.role === "ADMIN"} />;
}
