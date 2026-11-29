"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Store,
  UserRound,
} from "lucide-react";
import { ROLE_LABEL, homeForRole, type AppRole } from "@/lib/roles";

const DEMO = {
  admin: { email: "admin@rucola.com", password: "admin123" },
  staff: { email: "staff@rucola.com", password: "staff123" },
  pelanggan: { email: "pelanggan@rucola.com", password: "pelanggan123" },
};

type AuthenticatedUser = { name: string; role: string };

type LoginFormProps = {
  /** Dipanggil setelah autentikasi berhasil; kalau tidak diberikan, form redirect langsung. */
  onSuccess?: (payload: { user: AuthenticatedUser; modeLabel: string }) => void;
};

export default function LoginForm({ onSuccess }: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function authenticate(credentials: { email: string; password: string }, modeLabel?: string) {
    setError(null);
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credentials),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Gagal masuk. Periksa kembali akun Anda.");
        return;
      }

      const user: AuthenticatedUser = data.user;
      const role = user.role as AppRole;
      const label = modeLabel ?? `Mode: ${ROLE_LABEL[role] ?? "Staff"}`;

      if (onSuccess) {
        onSuccess({ user, modeLabel: label });
        return;
      }

      router.replace(homeForRole(role));
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    await authenticate({ email, password });
  }

  async function loginAsDemo(type: keyof typeof DEMO) {
    setEmail(DEMO[type].email);
    setPassword(DEMO[type].password);
    setShowPassword(false);
    await authenticate(DEMO[type], `Mode: Demo ${ROLE_LABEL[type === "pelanggan" ? "CUSTOMER" : type === "admin" ? "ADMIN" : "STAFF"]}`);
  }

  return (
    <div className="space-y-3.5">
      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          disabled={loading}
          onClick={() => void loginAsDemo("admin")}
          className="group flex flex-col items-center gap-1 rounded-xl border border-gold/30 bg-[#1C2224]/70 px-1.5 py-2.5 text-center transition hover:border-gold/60 hover:bg-[#182020] disabled:cursor-not-allowed disabled:opacity-60 sm:flex-row sm:gap-1.5 sm:px-2 sm:py-2 sm:text-left"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#4E9B78] to-[#1E5B45] text-white shadow-gold-sm">
            <ShieldCheck className="h-3.5 w-3.5" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[11px] font-semibold text-champagne">Admin</span>
            <span className="block truncate text-[9px] text-gold/80">Akses penuh</span>
          </span>
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={() => void loginAsDemo("staff")}
          className="group flex flex-col items-center gap-1 rounded-xl border border-[#2E8B57]/30 bg-[#14181A]/80 px-1.5 py-2.5 text-center transition hover:border-gold/40 hover:bg-[#1C2224] disabled:cursor-not-allowed disabled:opacity-60 sm:flex-row sm:gap-1.5 sm:px-2 sm:py-2 sm:text-left"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#17332A] text-lavender ring-1 ring-gold/20">
            <UserRound className="h-3.5 w-3.5" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[11px] font-semibold text-ivory">Staff</span>
            <span className="block truncate text-[9px] text-lavender">Order &amp; nota</span>
          </span>
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={() => void loginAsDemo("pelanggan")}
          className="group flex flex-col items-center gap-1 rounded-xl border border-[#2E8B57]/25 bg-[#0D1612] px-1.5 py-2.5 text-center transition hover:border-[#2E8B57]/60 hover:bg-[#12201A] disabled:cursor-not-allowed disabled:opacity-60 sm:flex-row sm:gap-1.5 sm:px-2 sm:py-2 sm:text-left"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0F2E23] text-[#8FC7AA] ring-1 ring-[#2E8B57]/30">
            <Store className="h-3.5 w-3.5" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[11px] font-semibold text-ivory">Pelanggan</span>
            <span className="block truncate text-[9px] text-[#8FC7AA]">Pesan sendiri</span>
          </span>
        </button>
      </div>

      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-gold/15" />
        <span className="text-[9px] font-semibold uppercase tracking-wider text-lavender/60">
          atau masuk manual
        </span>
        <div className="h-px flex-1 bg-gold/15" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label htmlFor="email" className="label">
            Email
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-lavender/60" />
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="nama@rucola.com"
              className="input pl-10"
            />
          </div>
        </div>

        <div>
          <label htmlFor="password" className="label">
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-lavender/60" />
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Masukkan password"
              className="input pl-10 pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-lavender/60 transition hover:bg-aubergine hover:text-champagne"
              aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-300/50 bg-red-50 px-3.5 py-3 text-xs font-medium text-red-400">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Memproses...
            </>
          ) : (
            "Masuk ke Aplikasi"
          )}
        </button>
      </form>

      <div className="space-y-2 text-center">
        <p className="text-[9px] leading-relaxed text-lavender/50">
          Demo: admin@rucola.com / admin123 &middot; staff@rucola.com / staff123 &middot;
          pelanggan@rucola.com / pelanggan123
        </p>
        <p className="text-[11px] text-lavender">
          Belum punya akun?{" "}
          <Link
            href="/register"
            className="font-semibold text-gold underline-offset-2 transition-colors hover:text-champagne hover:underline"
          >
            Daftar sebagai pelanggan
          </Link>
        </p>
      </div>
    </div>
  );
}
