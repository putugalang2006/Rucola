import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { signSession } from "@/lib/jwt";
import { SESSION_COOKIE, SESSION_MAX_AGE } from "@/lib/constants";
import { apiError } from "@/lib/api";

export const dynamic = "force-dynamic";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Registrasi mandiri — selalu membuat akun dengan peran CUSTOMER (Pelanggan).
 * Admin/Staff hanya bisa dibuat lewat seed atau pengelolaan internal.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("Format permintaan tidak valid.");
  }

  const input = (body ?? {}) as Record<string, unknown>;

  const name = typeof input.name === "string" ? input.name.trim() : "";
  const email =
    typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";
  const phone =
    typeof input.phone === "string" && input.phone.trim()
      ? input.phone.trim().slice(0, 30)
      : null;
  const address =
    typeof input.address === "string" && input.address.trim()
      ? input.address.trim().slice(0, 300)
      : null;

  if (name.length < 2) {
    return apiError("Nama wajib diisi (minimal 2 karakter).");
  }
  if (!EMAIL_PATTERN.test(email)) {
    return apiError("Format email tidak valid.");
  }
  if (password.length < 6) {
    return apiError("Password minimal 6 karakter.");
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return apiError("Email sudah terdaftar. Silakan masuk atau gunakan email lain.", 409);
  }

  const hashed = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      name,
      email,
      password: hashed,
      role: "CUSTOMER",
      phone,
      address,
    },
  });

  const token = await signSession({
    id: user.id,
    name: user.name,
    email: user.email,
    role: "CUSTOMER",
  });

  const response = NextResponse.json(
    {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: "CUSTOMER",
      },
    },
    { status: 201 }
  );

  response.cookies.set({
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });

  return response;
}
