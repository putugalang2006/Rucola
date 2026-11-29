import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import OrderClient from "@/components/OrderClient";

export const metadata = {
  title: "Order Baru",
};

export default async function OrderPage() {
  const user = await requireRole("ADMIN", "STAFF", "CUSTOMER");

  if (user.role === "CUSTOMER") {
    const profile = await prisma.user.findUnique({
      where: { id: user.id },
      select: { name: true, address: true, phone: true },
    });

    return (
      <OrderClient
        mode="customer"
        profile={{
          name: profile?.name ?? user.name,
          address: profile?.address ?? null,
          phone: profile?.phone ?? null,
        }}
      />
    );
  }

  return <OrderClient mode="staff" />;
}
