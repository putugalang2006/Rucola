import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE } from "./constants";
import { SessionUser, verifySession } from "./jwt";
import { AppRole, homeForRole } from "./roles";

export async function getSessionUser(): Promise<SessionUser | null> {
  const token = cookies().get(SESSION_COOKIE)?.value;
  return verifySession(token);
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

/** Hanya mengizinkan peran tertentu; peran lain dialihkan ke beranda miliknya. */
export async function requireRole(...roles: AppRole[]): Promise<SessionUser> {
  const user = await requireUser();
  if (!roles.includes(user.role)) redirect(homeForRole(user.role));
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect(homeForRole(user.role));
  return user;
}

export async function requireStaff(): Promise<SessionUser> {
  return requireRole("ADMIN", "STAFF");
}

export async function requireCustomer(): Promise<SessionUser> {
  return requireRole("CUSTOMER");
}
