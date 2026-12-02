import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/constants";
import { verifySession } from "@/lib/jwt";
import { homeForRole } from "@/lib/roles";

const PUBLIC_PATHS = ["/login", "/register"];
const MUTATION_METHODS = ["POST", "PUT", "PATCH", "DELETE"];

/** Halaman operasional toko — hanya ADMIN & STAFF. */
const STAFF_ONLY_PAGES = ["/transaksi"];

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isApi = pathname.startsWith("/api");
  const isAuthApi = pathname.startsWith("/api/auth/");
  const isPublic = PUBLIC_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );

  if (isAuthApi) return NextResponse.next();

  // Halaman showcase selalu bisa diakses (sudah login maupun belum).
  if (pathname === "/mockup" || pathname.startsWith("/mockup/")) {
    return NextResponse.next();
  }

  // Preview halaman login/daftar di dalam mockup (?preview=1) tidak dialihkan.
  if (isPublic && request.nextUrl.searchParams.get("preview") === "1") {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const user = await verifySession(token);

  if (!user) {
    if (isApi) {
      return NextResponse.json(
        { error: "Sesi tidak valid. Silakan login kembali." },
        { status: 401 }
      );
    }
    if (isPublic) return NextResponse.next();
    const loginUrl = new URL("/login", request.url);
    if (pathname !== "/") loginUrl.searchParams.set("next", pathname + search);
    return NextResponse.redirect(loginUrl);
  }

  const isCustomer = user.role === "CUSTOMER";

  // Sudah login: halaman login/daftar dialihkan ke beranda sesuai peran.
  if (isPublic) {
    return NextResponse.redirect(new URL(homeForRole(user.role), request.url));
  }

  // Dashboard (UI & API) hanya untuk ADMIN.
  if (
    (pathname === "/dashboard" || pathname.startsWith("/api/dashboard")) &&
    user.role !== "ADMIN"
  ) {
    if (isApi) {
      return NextResponse.json(
        { error: "Akses ditolak. Dashboard hanya untuk Admin." },
        { status: 403 }
      );
    }
    return NextResponse.redirect(new URL(homeForRole(user.role), request.url));
  }

  // Riwayat seluruh transaksi hanya untuk ADMIN & STAFF.
  if (
    isCustomer &&
    STAFF_ONLY_PAGES.some(
      (path) => pathname === path || pathname.startsWith(`${path}/`)
    )
  ) {
    return NextResponse.redirect(new URL("/pesanan", request.url));
  }

  // "Pesanan Saya" khusus pelanggan; staff/admin diarahkan ke riwayat transaksi.
  if (
    (pathname === "/pesanan" || pathname.startsWith("/pesanan/")) &&
    !isCustomer
  ) {
    return NextResponse.redirect(new URL(homeForRole(user.role), request.url));
  }

  // "Profil Saya" khusus pelanggan.
  if (
    (pathname === "/profil" || pathname.startsWith("/profil/")) &&
    !isCustomer
  ) {
    return NextResponse.redirect(new URL(homeForRole(user.role), request.url));
  }

  // Mutasi katalog hanya untuk ADMIN (STAFF & pelanggan read-only).
  if (
    pathname.startsWith("/api/products") &&
    MUTATION_METHODS.includes(request.method) &&
    user.role !== "ADMIN"
  ) {
    return NextResponse.json(
      { error: "Akses ditolak. Hanya Admin yang dapat mengubah katalog." },
      { status: 403 }
    );
  }

  // Export laporan hanya untuk ADMIN.
  if (pathname.startsWith("/api/export") && user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Akses ditolak. Export laporan hanya untuk Admin." },
      { status: 403 }
    );
  }

  // Pelanggan hanya boleh mengubah status lewat pengajuan pembatalan
  // (validasi aksi & kepemilikan ditangani route /api/orders/[id]).
  // Menghapus transaksi tetap khusus Admin.
  if (
    isCustomer &&
    /^\/api\/orders\/[^/]+$/.test(pathname) &&
    request.method === "DELETE"
  ) {
    return NextResponse.json(
      { error: "Akses ditolak. Pelanggan hanya dapat melihat pesanannya." },
      { status: 403 }
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
