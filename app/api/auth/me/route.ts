import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { apiError } from "@/lib/api";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return apiError("Belum login.", 401);
  return NextResponse.json({ user });
}
