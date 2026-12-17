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
} from "lucide-react";
import { ROLE_LABEL, homeForRole, type AppRole } from "@/lib/roles";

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

  return (
    <div className="space-y-3.5">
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

      <div className="text-center">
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
