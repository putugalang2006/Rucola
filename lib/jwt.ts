import { SignJWT, jwtVerify } from "jose";
import { AppRole, normalizeRole } from "./roles";

export type Role = AppRole;

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

const secret = () =>
  new TextEncoder().encode(
    process.env.JWT_SECRET ||
      "rucola-food-suplier-fallback-secret-change-me-in-production"
  );

export async function signSession(user: SessionUser): Promise<string> {
  return new SignJWT({
    name: user.name,
    email: user.email,
    role: user.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret());
}

export async function verifySession(
  token: string | undefined | null
): Promise<SessionUser | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), {
      algorithms: ["HS256"],
    });
    if (!payload.sub) return null;
    const role = normalizeRole(payload.role);
    return {
      id: payload.sub,
      name: typeof payload.name === "string" ? payload.name : "Pengguna",
      email: typeof payload.email === "string" ? payload.email : "",
      role,
    };
  } catch {
    return null;
  }
}
