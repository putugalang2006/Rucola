"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  Save,
  ShieldCheck,
  Store,
} from "lucide-react";
import ThemeToggle from "./ThemeToggle";
import { useToast } from "./Toast";

export type ProfileUser = {
  name: string;
  email: string;
  role: string;
  phone: string | null;
  address: string | null;
  createdAt?: string | Date;
};

const roleLabel: Record<string, string> = {
  ADMIN: "Admin",
  STAFF: "Staff",
  CUSTOMER: "Pelanggan",
};

export default function ProfilClient({ user }: { user: ProfileUser }) {
  const router = useRouter();
  const { toast } = useToast();

  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [address, setAddress] = useState(user.address ?? "");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const isCustomer = user.role === "CUSTOMER";

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSaved(false);

    if (name.trim().length < 2) {
      setError("Nama wajib diisi (minimal 2 karakter).");
      return;
    }
    if (newPassword && newPassword !== confirmPassword) {
      setError("Konfirmasi password baru tidak sama.");
      return;
    }
    if (newPassword && newPassword.length < 6) {
      setError("Password baru minimal 6 karakter.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim() || null,
          address: address.trim() || null,
          ...(newPassword ? { currentPassword, newPassword } : {}),
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Gagal menyimpan profil.");
        return;
      }

      setSaved(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast("Profil berhasil diperbarui.");
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server. Coba lagi.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-gold">
            <Store className="h-3.5 w-3.5" />
            Akun Pelanggan
          </div>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-ivory sm:text-3xl">
            Profil Saya
          </h1>
          <p className="mt-1 text-sm text-lavender">
            Data di bawah dipakai otomatis saat Anda membuat pesanan.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <ThemeToggle className="hidden lg:inline-flex" />
          <span className="badge border border-accent/45 bg-success-surface-soft/80 px-3 py-1 text-[10px] text-champagne">
            <ShieldCheck className="h-3 w-3 text-success-icon" />
            {roleLabel[user.role] ?? user.role}
          </span>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <form onSubmit={handleSubmit} className="card anim-rise space-y-4 p-4 sm:p-5">
          <div className="flex items-center gap-2 border-b border-accent/15 pb-3">
            <Building2 className="h-4 w-4 text-gold" />
            <h2 className="text-sm font-bold text-ivory">Data Pelanggan</h2>
          </div>

          <div>
            <label htmlFor="profile-name" className="label">
              Nama Usaha / Nama Anda <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Building2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-lavender/60" />
              <input
                id="profile-name"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Contoh: Warung Sari Rasa"
                className="input pl-10"
              />
            </div>
            <p className="mt-1 text-[10px] text-lavender/60">
              Nama ini tercetak pada nota dan daftar pesanan Anda.
            </p>
          </div>

          <div>
            <label htmlFor="profile-email" className="label">
              Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-lavender/40" />
              <input
                id="profile-email"
                value={user.email}
                disabled
                className="input cursor-not-allowed pl-10 opacity-60"
              />
            </div>
            <p className="mt-1 text-[10px] text-lavender/60">
              Email tidak dapat diubah. Hubungi admin jika perlu menggantinya.
            </p>
          </div>

          <div>
            <label htmlFor="profile-phone" className="label">
              No. WhatsApp
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-lavender/60" />
              <input
                id="profile-phone"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="0812xxxxxxx"
                className="input pl-10"
              />
            </div>
          </div>

          <div>
            <label htmlFor="profile-address" className="label">
              Alamat Pengiriman
            </label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-lavender/60" />
              <textarea
                id="profile-address"
                rows={3}
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="Contoh: Jl. Danau Tamblingan No. 21, Sanur, Denpasar"
                className="input resize-none pl-10"
              />
            </div>
            <p className="mt-1 text-[10px] text-lavender/60">
              Dipakai sebagai alamat kirim default pada setiap pesanan baru.
            </p>
          </div>

          <div className="space-y-3 border-t border-accent/15 pt-4">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-gold" />
              <h2 className="text-sm font-bold text-ivory">Ubah Password</h2>
              <span className="text-[10px] font-normal text-lavender/60">
                (opsional — biarkan kosong kalau tidak diubah)
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="current-password" className="label">
                  Password Saat Ini
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-lavender/60" />
                  <input
                    id="current-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(event) => setCurrentPassword(event.target.value)}
                    placeholder="Password yang dipakai login"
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
                <label htmlFor="new-password" className="label">
                  Password Baru
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-lavender/60" />
                  <input
                    id="new-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    placeholder="Min. 6 karakter"
                    className="input pl-10"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="confirm-password" className="label">
                  Ulangi Password Baru
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-lavender/60" />
                  <input
                    id="confirm-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Ulangi password baru"
                    className="input pl-10"
                  />
                </div>
              </div>
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-300/50 bg-red-50 px-3.5 py-3 text-xs font-medium text-red-400">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          {saved && !error && (
            <div className="flex items-center gap-2 rounded-xl border border-accent/40 bg-success-surface-strong px-3.5 py-3 text-xs font-medium text-success-text">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Profil tersimpan.
            </div>
          )}

          <button type="submit" disabled={saving} className="btn-primary w-full py-2.5">
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Menyimpan...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Simpan Perubahan
              </>
            )}
          </button>
        </form>

        <aside className="space-y-4">
          <div className="card anim-rise p-4 sm:p-5" style={{ animationDelay: "90ms" }}>
            <h2 className="text-sm font-bold text-ivory">Ringkasan Akun</h2>
            <div className="mt-3 space-y-2.5 text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-lavender/60">Peran</span>
                <span className="font-semibold text-champagne">
                  {roleLabel[user.role] ?? user.role}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-lavender/60">Email</span>
                <span className="truncate font-semibold text-ivory">{user.email}</span>
              </div>
              {user.createdAt && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-lavender/60">Terdaftar</span>
                  <span className="font-semibold text-ivory">
                    {new Date(user.createdAt).toLocaleDateString("id-ID", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>
              )}
            </div>
          </div>

          {isCustomer && (
            <div className="anim-rise card p-4 text-[11px] leading-relaxed text-lavender sm:p-5" style={{ animationDelay: "150ms" }}>
              <p className="font-semibold text-ivory">Alamat kosong?</p>
              <p className="mt-1">
                Isi kolom <strong className="text-champagne">Alamat Pengiriman</strong> lalu
                simpan. Alamat ini otomatis muncul di kartu &ldquo;Dikirim ke&rdquo; saat Anda
                membuat pesanan dan tercetak pada nota PDF.
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
