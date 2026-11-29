import { NextResponse } from "next/server";
import { getSessionUser } from "./auth";
import { SessionUser } from "./jwt";
import { AppRole, isStaffRole } from "./roles";

export function apiError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function requireApiUser(): Promise<
  { user: SessionUser; response: null } | { user: null; response: NextResponse }
> {
  const user = await getSessionUser();
  if (!user) {
    return {
      user: null,
      response: apiError("Sesi tidak valid. Silakan login kembali.", 401),
    };
  }
  return { user, response: null };
}

export async function requireApiAdmin(): Promise<
  { user: SessionUser; response: null } | { user: null; response: NextResponse }
> {
  const result = await requireApiUser();
  if (!result.user) return result;
  if (result.user.role !== "ADMIN") {
    return {
      user: null,
      response: apiError("Akses ditolak. Fitur ini hanya untuk Admin.", 403),
    };
  }
  return { user: result.user, response: null };
}

/** Admin & Staff (bukan pelanggan). */
export async function requireApiStaff(): Promise<
  { user: SessionUser; response: null } | { user: null; response: NextResponse }
> {
  const result = await requireApiUser();
  if (!result.user) return result;
  if (!isStaffRole(result.user.role)) {
    return {
      user: null,
      response: apiError("Akses ditolak. Fitur ini hanya untuk Admin & Staff.", 403),
    };
  }
  return { user: result.user, response: null };
}

/** Hanya pelanggan. */
export async function requireApiCustomer(): Promise<
  { user: SessionUser; response: null } | { user: null; response: NextResponse }
> {
  const result = await requireApiUser();
  if (!result.user) return result;
  if (result.user.role !== "CUSTOMER") {
    return {
      user: null,
      response: apiError("Akses ditolak. Fitur ini hanya untuk Pelanggan.", 403),
    };
  }
  return { user: result.user, response: null };
}

export function hasRole(user: SessionUser, ...roles: AppRole[]): boolean {
  return roles.includes(user.role);
}

export function isNonNegativeInt(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

export function isPositiveNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}
