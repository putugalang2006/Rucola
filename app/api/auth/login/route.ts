import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { signSession } from "@/lib/jwt";
import { SESSION_COOKIE, SESSION_MAX_AGE } from "@/lib/constants";
import { apiError } from "@/lib/api";
import { normalizeRole } from "@/lib/roles";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("Format permintaan tidak valid.");
  }

  const { email, password } = (body ?? {}) as {
    email?: unknown;
    password?: unknown;
  };

  if (typeof email !== "string" || typeof password !== "string") {
    return apiError("Email dan password wajib diisi.");
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !password) {
    return apiError("Email dan password wajib diisi.");
  }

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (!user) {
    return apiError("Email atau password salah.", 401);
  }

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    return apiError("Email atau password salah.", 401);
  }

  const role = normalizeRole(user.role);
  const token = await signSession({
    id: user.id,
    name: user.name,
    email: user.email,
    role,
  });

  const response = NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role,
    },
  });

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
