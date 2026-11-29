"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ShieldCheck, Sparkles, Store, UserRound } from "lucide-react";
import { ROLE_LABEL, type AppRole } from "@/lib/roles";

type LoginSuccessOverlayProps = {
  show: boolean;
  name?: string;
  role?: string;
  modeLabel?: string;
  /** Judul overlay; beri nilai lain untuk alur pendaftaran. */
  title?: string;
  /** Teks status kecil di bawah judul. */
  hint?: string;
};

/**
 * Cinematic login success overlay (~2.2 detik).
 *
 * Koreografi:
 *  0.0s - 0.5s  kartu login menyusut & memudar (ditangani parent), cahaya hijau menguat
 *  0.4s - 1.2s  lingkaran glassmorphism emerald + checkmark SVG (pathLength) + ripple
 *  0.9s - 1.5s  teks sambutan & badge role, staggered fade-up + shimmer
 *  1.6s - 2.2s  portal zoom-fade sebelum masuk ke halaman berikutnya
 */
export default function LoginSuccessOverlay({
  show,
  name,
  role,
  modeLabel,
  title = "Selamat Datang Kembali",
  hint = "Menyiapkan halaman",
}: LoginSuccessOverlayProps) {
  const reduceMotion = useReducedMotion();
  const d = (seconds: number) => (reduceMotion ? 0.01 : seconds);

  const isAdmin = role === "ADMIN";
  const roleLabel =
    role === "ADMIN" || role === "STAFF" || role === "CUSTOMER"
      ? ROLE_LABEL[role as AppRole]
      : "Staff";

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="login-success-overlay"
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-[70] flex items-center justify-center overflow-hidden bg-[#0B1410]/60"
        >
          {/* Lapisan dasar + cahaya hijau yang menguat */}
          <motion.div
            className="absolute inset-0 bg-[#0B1410]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.85 }}
            transition={{ duration: d(0.55), delay: d(0.08), ease: "easeOut" }}
          />
          <motion.div
            className="absolute inset-0"
            style={{
              backgroundImage:
                "radial-gradient(circle at 50% 50%, rgba(46,139,87,0.42) 0%, rgba(22,56,40,0.28) 34%, rgba(11,20,16,0) 70%)",
            }}
            initial={{ opacity: 0, scale: 0.88 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: d(0.9), delay: d(0.12), ease: "easeOut" }}
          />
          {/* Grid halus agar konsisten dengan halaman login */}
          <div className="aurora-grid absolute inset-0 opacity-[0.05]" />

          {/* Ripple gelombang cahaya */}
          {[0, 0.28].map((offset, index) => (
            <motion.span
              key={`ripple-${index}`}
              className="absolute h-40 w-40 rounded-full border border-[#2E8B57]/50"
              style={{ boxShadow: "0 0 60px -18px rgba(46,139,87,0.65)" }}
              initial={{ scale: 0.75, opacity: 0 }}
              animate={{ scale: reduceMotion ? 1 : 3.1, opacity: [0, 0.5, 0] }}
              transition={{
                duration: d(1.4),
                delay: d(0.7 + offset),
                ease: "easeOut",
                repeat: reduceMotion ? 0 : 1,
                repeatDelay: 0.1,
              }}
            />
          ))}

          {/* Konten: zoom-fade portal di akhir */}
          <motion.div
            className="relative flex flex-col items-center px-6 text-center"
            initial={{ opacity: 1, scale: 1 }}
            animate={{ opacity: reduceMotion ? 1 : 0, scale: reduceMotion ? 1 : 1.14 }}
            transition={{ duration: d(0.6), delay: d(1.6), ease: "easeIn" }}
          >
            <motion.div
              className="relative flex h-36 w-36 items-center justify-center rounded-full border border-[#2E8B57]/45 bg-white/[0.06] backdrop-blur-xl"
              style={{ boxShadow: "0 0 90px -18px rgba(46,139,87,0.85)" }}
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", duration: d(0.7), bounce: reduceMotion ? 0 : 0.24, delay: d(0.4) }}
            >
              <svg viewBox="0 0 52 52" className="h-16 w-16" aria-hidden="true">
                <motion.circle
                  cx="26"
                  cy="26"
                  r="23"
                  fill="none"
                  stroke="#2E8B57"
                  strokeWidth="1.6"
                  initial={{ pathLength: 0, opacity: 0.3 }}
                  animate={{ pathLength: 1, opacity: 0.6 }}
                  transition={{ duration: d(0.6), delay: d(0.45), ease: "easeOut" }}
                />
                <motion.path
                  d="M14.5 27.4 L22.4 35.4 L37.8 18.6"
                  fill="none"
                  stroke="#5FCB93"
                  strokeWidth="3.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: d(0.45), delay: d(0.62), ease: "easeOut" }}
                />
              </svg>
            </motion.div>

            <div className="relative mt-7 overflow-hidden">
              <motion.h2
                className="text-2xl font-bold tracking-tight text-ivory sm:text-3xl"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: d(0.5), delay: d(0.9), ease: "easeOut" }}
              >
                {title}
              </motion.h2>

              {/* Kilauan cahaya (shimmer) menyapu teks */}
              {!reduceMotion && (
                <motion.span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 w-1/3"
                  style={{
                    backgroundImage:
                      "linear-gradient(105deg, transparent 30%, rgba(255,255,255,0.16) 50%, transparent 70%)",
                  }}
                  initial={{ x: "-140%" }}
                  animate={{ x: "320%" }}
                  transition={{ duration: 0.95, delay: 1.15, ease: "easeInOut" }}
                />
              )}
            </div>

            <motion.p
              className="mt-2 text-sm text-lavender"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: d(0.45), delay: d(1.02), ease: "easeOut" }}
            >
              {name ? `Halo, ${name}` : "Autentikasi berhasil"}
            </motion.p>

            <motion.div
              className="mt-5 flex flex-wrap items-center justify-center gap-2"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: d(0.45), delay: d(1.12), ease: "easeOut" }}
            >
              <span className="badge border border-[#2E8B57]/45 bg-[#163828]/80 px-3 py-1 text-[10px] text-champagne">
                {isAdmin ? (
                  <ShieldCheck className="h-3 w-3 text-[#5FCB93]" />
                ) : role === "CUSTOMER" ? (
                  <Store className="h-3 w-3 text-[#5FCB93]" />
                ) : (
                  <UserRound className="h-3 w-3 text-[#5FCB93]" />
                )}
                {modeLabel ?? `Mode: ${roleLabel}`}
              </span>
              <span className="badge border border-gold/25 bg-[#14181A]/80 px-3 py-1 text-[10px] text-lavender">
                <Sparkles className="h-3 w-3 text-gold" />
                {hint}
              </span>
            </motion.div>
          </motion.div>

          {/* Kilatan akhir sebelum pindah halaman */}
          <motion.div
            className="absolute inset-0"
            style={{
              backgroundImage:
                "radial-gradient(circle at 50% 50%, rgba(46,139,87,0.55) 0%, rgba(11,20,16,0) 62%)",
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: reduceMotion ? 0 : [0, 0.85, 0] }}
            transition={{ duration: d(0.7), delay: d(1.65), ease: "easeIn" }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
