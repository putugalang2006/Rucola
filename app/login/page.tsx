import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { homeForRole } from "@/lib/roles";
import AuroraBackground from "@/components/AuroraBackground";
import LoginScreen from "@/components/LoginScreen";
import { COMPANY } from "@/lib/constants";

export const metadata = {
  title: "Masuk",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams?: { preview?: string };
}) {
  const isPreview = searchParams?.preview === "1";
  const user = await getSessionUser();
  if (user && !isPreview) redirect(homeForRole(user.role));

  return (
    <main className="relative flex min-h-[100svh] items-center justify-center overflow-hidden bg-[#0B1410] px-5 py-6">
      <AuroraBackground />

      <LoginScreen
        skipIntro={isPreview}
        company={{
          name: COMPANY.name,
          location: COMPANY.location,
          phone: COMPANY.phone,
        }}
      />
    </main>
  );
}
