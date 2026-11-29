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
  MapPin,
  Phone,
  Store,
  UserRound,
} from "lucide-react";

type RegisterSuccessPayload = {
  user: { name: string; role: string };
};

type RegisterFormProps = {
  /** Dipanggil setelah akun berhasil dibuat; kalau tidak diberikan, form redirect langsung. */
  onSuccess?: (payload: RegisterSuccessPayload) => void;
};

export default function RegisterForm({ onSuccess }: RegisterFormProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError("Nama wajib diisi (minimal 2 karakter).");
      return;
    }
    if (password.length < 6) {
      setError("Password minimal 6 karakter.");
      return;
    }
    if (password !== confirm) {
      setError("Konfirmasi password tidak sama.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || null,
          address: address.trim() || null,
          password,
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Pendaftaran gagal. Coba lagi.");
        return;
      }

      if (onSuccess) {
        onSuccess({ user: data.user });
        return;
      }

      router.replace("/pesanan");
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3.5">
      <div className="flex items-center gap-2 rounded-xl border border-[#2E8B57]/25 bg-[#0D1612] px-3 py-2.5">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0F2E23] text-[#8FC7AA] ring-1 ring-[#2E8B57]/30">
          <Store className="h-3.5 w-3.5" />
        </span>
        <p className="text-[10px] leading-relaxed text-[#8FC7AA]">
          Akun ini dibuat dengan peran{" "}
          <strong className="font-semibold text-champagne">Pelanggan</strong> — pesan sendiri,
          pantau pesanan, dan unduh nota PDF.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label htmlFor="name" className="label">
            Nama Usaha / Nama Anda <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-lavender/60" />
            <input
              id="name"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Contoh: Warung Sari Rasa"
              className="input pl-10"
            />
          </div>
        </div>

        <div>
          <label htmlFor="register-email" className="label">
            Email <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-lavender/60" />
            <input
              id="register-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="nama@email.com"
              className="input pl-10"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="phone" className="label">
              No. WhatsApp <span className="font-normal normal-case text-lavender/50">(opsional)</span>
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-lavender/60" />
              <input
                id="phone"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="0812xxxxxxx"
                className="input pl-10"
              />
            </div>
          </div>
          <div>
            <label htmlFor="address" className="label">
              Alamat Kirim <span className="font-normal normal-case text-lavender/50">(opsional)</span>
            </label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-lavender/60" />
              <input
                id="address"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="Denpasar Barat"
                className="input pl-10"
              />
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="register-password" className="label">
              Password <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-lavender/60" />
              <input
                id="register-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={6}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Min. 6 karakter"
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
          <div>
            <label htmlFor="confirm" className="label">
              Ulangi Password <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-lavender/60" />
              <input
                id="confirm"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={6}
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                placeholder="Ulangi password"
                className="input pl-10"
              />
            </div>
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
              Mendaftarkan akun...
            </>
          ) : (
            "Daftar & Mulai Pesan"
          )}
        </button>
      </form>

      <p className="text-center text-[11px] text-lavender">
        Sudah punya akun?{" "}
        <Link
          href="/login"
          className="font-semibold text-gold underline-offset-2 transition-colors hover:text-champagne hover:underline"
        >
          Masuk di sini
        </Link>
      </p>
    </div>
  );
}
