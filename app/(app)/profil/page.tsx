import { notFound } from "next/navigation";
import { requireCustomer } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import ProfilClient from "@/components/ProfilClient";

export const metadata = {
  title: "Profil Saya",
};

export default async function ProfilPage() {
  const session = await requireCustomer();
  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: {
      name: true,
      email: true,
      role: true,
      phone: true,
      address: true,
      createdAt: true,
    },
  });

  if (!user) notFound();

  return <ProfilClient user={user} />;
}
