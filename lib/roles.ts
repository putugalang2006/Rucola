/**
 * Sumber tunggal untuk peran pengguna (dipakai middleware, API, dan UI).
 * ADMIN   — akses penuh (dashboard keuangan, katalog, order, transaksi, hapus).
 * STAFF   — operasional: katalog read-only, buat order, riwayat transaksi.
 * CUSTOMER — pelanggan: katalog read-only, buat pesanan sendiri, riwayat & nota sendiri.
 */
export type AppRole = "ADMIN" | "STAFF" | "CUSTOMER";

export const APP_ROLES: AppRole[] = ["ADMIN", "STAFF", "CUSTOMER"];

export function normalizeRole(value: unknown): AppRole {
  if (value === "ADMIN") return "ADMIN";
  if (value === "CUSTOMER") return "CUSTOMER";
  return "STAFF";
}

export const ROLE_LABEL: Record<AppRole, string> = {
  ADMIN: "Admin",
  STAFF: "Staff",
  CUSTOMER: "Pelanggan",
};

/** Halaman pertama setelah login / saat membuka "/". */
export function homeForRole(role: AppRole): string {
  if (role === "ADMIN") return "/dashboard";
  if (role === "CUSTOMER") return "/pesanan";
  return "/katalog";
}

export function isStaffRole(role: AppRole): boolean {
  return role === "ADMIN" || role === "STAFF";
}
