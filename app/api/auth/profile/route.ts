import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireApiUser, apiError } from "@/lib/api";
import { signSession } from "@/lib/jwt";
import { normalizeRole } from "@/lib/roles";
import { SESSION_COOKIE, SESSION_MAX_AGE } from "@/lib/constants";

export const dynamic = "force-dynamic";

/**
 * Perbarui profil pengguna yang sedang login (nama, WhatsApp, alamat, password).
 * Peran (role) tidak pernah bisa diubah dari endpoint ini.
 */
export async function PATCH(request: Request) {
  const { user, response } = await requireApiUser();
  if (!user) return response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("Format permintaan tidak valid.");
  }

  const input = (body ?? {}) as Record<string, unknown>;

  const name = typeof input.name === "string" ? input.name.trim() : "";
  const phone =
    typeof input.phone === "string" && input.phone.trim()
      ? input.phone.trim().slice(0, 30)
      : null;
  const address =
    typeof input.address === "string" && input.address.trim()
      ? input.address.trim().slice(0, 300)
      : null;
  const currentPassword =
    typeof input.currentPassword === "string" ? input.currentPassword : "";
  const newPassword =
    typeof input.newPassword === "string" ? input.newPassword : "";

  if (name.length < 2) {
    return apiError("Nama wajib diisi (minimal 2 karakter).");
  }

  const data: {
    name: string;
    phone: string | null;
    address: string | null;
    password?: string;
  } = { name, phone, address };

  if (newPassword) {
    if (newPassword.length < 6) {
      return apiError("Password baru minimal 6 karakter.");
    }
    const stored = await prisma.user.findUnique({
      where: { id: user.id },
      select: { password: true },
    });
    if (!stored) return apiError("Akun tidak ditemukan.", 404);

    const valid = await bcrypt.compare(currentPassword, stored.password);
    if (!valid) return apiError("Password saat ini salah.");

    data.password = await bcrypt.hash(newPassword, 10);
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      phone: true,
      address: true,
    },
  });

  // Terbitkan ulang sesi agar nama terbaru langsung tampil di sidebar/header.
  const token = await signSession({
    id: updated.id,
    name: updated.name,
    email: updated.email,
    role: normalizeRole(updated.role),
  });

  const result = NextResponse.json({ user: updated });
  result.cookies.set({
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });

  return result;
}
