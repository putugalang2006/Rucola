import { requireCustomer } from "@/lib/auth";
import PesananClient from "@/components/PesananClient";

export const metadata = {
  title: "Pesanan Saya",
};

export default async function PesananPage() {
  const user = await requireCustomer();
  return <PesananClient customerName={user.name} />;
}
