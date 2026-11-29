"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import LoginForm from "./LoginForm";
import LoginSuccessOverlay from "./LoginSuccessOverlay";
import { homeForRole, type AppRole } from "@/lib/roles";

export type LoginCompany = {
  name: string;
  location: string;
  phone: string;
};

type LoginSuccessPayload = {
  user: { name: string; role: string };
  modeLabel: string;
};

type Session = {
  name: string;
  role: string;
  modeLabel: string;
  destination: string;
};

/** Total durasi koreografi overlay (ms) sebelum redirect. */
const OVERLAY_DURATION = 2200;

export default function LoginScreen({ company }: { company: LoginCompany }) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [session, setSession] = useState<Session | null>(null);

  const handleSuccess = useCallback(({ user, modeLabel }: LoginSuccessPayload) => {
    setSession({
      name: user.name,
      role: user.role,
      modeLabel,
      destination: homeForRole(user.role as AppRole),
    });
  }, []);

  useEffect(() => {
    if (!session) return;

    const total = reduceMotion ? 900 : OVERLAY_DURATION;
    const timer = window.setTimeout(() => {
      router.replace(session.destination);
      router.refresh();
    }, total);

    return () => window.clearTimeout(timer);
  }, [session, reduceMotion, router]);

  return (
    <>
      <div className="relative w-full max-w-[26rem]">
        <div className="mb-5 flex items-center justify-center gap-3">
          <div className="h-14 w-14 shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-mark.png"
              alt="Logo RUCOLA FOOD SUPLIER"
              className="h-full w-full object-contain drop-shadow-[0_10px_24px_rgba(0,0,0,0.7)]"
            />
          </div>
          <div className="text-left">
            <p className="font-display text-xl font-semibold leading-none tracking-[0.16em] text-champagne">
              RUCOLA
            </p>
            <p className="mt-1.5 font-display text-[10px] uppercase leading-none tracking-[0.36em] text-gold">
              Food Suplier
            </p>
          </div>
        </div>

        {/* Kartu login: menyusut & memudar saat autentikasi berhasil */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 14, scale: 0.985 }}
          animate={
            session
              ? { scale: 0.93, opacity: 0.12, filter: "blur(6px)" }
              : { scale: 1, opacity: 1, filter: "blur(0px)" }
          }
          transition={{ type: "spring", duration: 0.5, bounce: 0 }}
          className="rounded-2xl border border-gold/30 bg-[#14181A]/90 p-5 shadow-card backdrop-blur-xl sm:p-6"
        >
          <div className="mb-4 text-center">
            <h1 className="text-lg font-bold tracking-tight text-ivory">
              Selamat Datang Kembali
            </h1>
            <p className="mt-1 text-[11px] leading-relaxed text-lavender">
              Masuk untuk mengelola katalog, order, dan laporan keuangan.
            </p>
          </div>

          <LoginForm onSuccess={handleSuccess} />
        </motion.div>

        <p className="mt-4 text-center text-[10px] leading-relaxed tracking-wide text-lavender/60">
          {company.name} &nbsp;|&nbsp; {company.location} &nbsp;|&nbsp; Telp: {company.phone}
        </p>
      </div>

      <LoginSuccessOverlay
        show={session !== null}
        name={session?.name}
        role={session?.role}
        modeLabel={session?.modeLabel}
      />
    </>
  );
}
