import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { homeForRole } from "@/lib/roles";

export default async function HomePage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  redirect(homeForRole(user.role));
}
