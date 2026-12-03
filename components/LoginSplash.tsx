"use client";

import { motion } from "framer-motion";

/**
 * Intro singkat halaman login.
 * Durasi tampil ±2 detik, lalu memudar & terangkat 10px selama 0.5 detik.
 * Komponen ini hanya dirender sekali per tab (lihat sessionStorage di LoginScreen).
 */
export default function LoginSplash() {
  return (
    <motion.div
      id="rucola-splash"
      role="status"
      aria-label="Memuat RUCOLA FOOD SUPLIER"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" } }}
      exit={{
        opacity: 0,
        y: -10,
        transition: { duration: 0.5, ease: [0.4, 0, 0.2, 1] },
      }}
      className="fixed inset-0 z-50 flex min-h-[100svh] items-center justify-center overflow-hidden bg-[#091510]"
    >
      {/* Pendaran emerald + tekstur grid yang sangat halus */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_42%,rgba(46,125,91,0.22)_0%,rgba(9,21,16,0)_62%)]" />
        <div className="aurora-grid absolute inset-0 opacity-[0.035]" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#2E7D5B]/50 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#2E7D5B]/25 to-transparent" />
      </div>

      <div className="relative flex flex-col items-center px-6 text-center">
        {/* Logo + halo emerald */}
        <div className="relative flex h-36 w-36 items-center justify-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.78 }}
            animate={{ opacity: [0.55, 0.85, 0.6], scale: [0.92, 1.06, 0.98] }}
            transition={{ duration: 1.8, ease: "easeInOut" }}
            className="absolute h-24 w-24 rounded-full bg-[#2E7D5B]/40 blur-3xl"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="absolute h-28 w-28 rounded-full border border-[#2E7D5B]/30 bg-[#0C1D16]/60 shadow-[0_0_70px_-18px_rgba(46,125,91,0.85)]"
          />
          <motion.img
            src="/logo-mark.png"
            alt="Logo daun RUCOLA FOOD SUPLIER"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="relative h-20 w-20 object-contain drop-shadow-[0_0_28px_rgba(46,139,87,0.45)]"
          />
        </div>

        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
          className="mt-5 font-display text-[34px] font-semibold leading-none tracking-[0.16em] text-[#F4F8F5] sm:text-[40px]"
        >
          RUCOLA
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="mt-2.5 text-[10px] font-medium uppercase tracking-[0.46em] text-[#9FB1A7]"
        >
          FOOD SUPLIER
        </motion.p>

        {/* Progress bar 140px — terisi penuh dalam 1.5 detik */}
        <div
          id="rucola-splash-progress"
          role="presentation"
          className="mt-8 h-[3px] w-[140px] overflow-hidden rounded-full bg-[#2E7D5B]/20"
        >
          <motion.div
            initial={{ width: "0%" }}
            animate={{ width: "100%" }}
            transition={{ duration: 1.5, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="h-full rounded-full bg-[#2E7D5B] shadow-[0_0_14px_rgba(46,125,91,0.9)]"
          />
        </div>
      </div>
    </motion.div>
  );
}