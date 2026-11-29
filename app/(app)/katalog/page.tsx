import { requireUser } from "@/lib/auth";
import KatalogClient from "@/components/KatalogClient";

export const metadata = {
  title: "Katalog Produk",
};

export default async function KatalogPage() {
  const user = await requireUser();
  return <KatalogClient isAdmin={user.role === "ADMIN"} />;
}
