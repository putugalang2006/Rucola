"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import LoginForm from "./LoginForm";
import LoginSplash from "./LoginSplash";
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

/** Splash hanya tampil sekali per tab; durasi tampil sebelum exit 0.5 detik. */
const INTRO_SEEN_KEY = "rucola_intro_seen";
const INTRO_HOLD_MS = 2000;

type LoginScreenProps = {
  company: LoginCompany;
  /** Lewati intro untuk pratinjau internal / audit mobile. */
  skipIntro?: boolean;
};

export default function LoginScreen({ company, skipIntro = false }: LoginScreenProps) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [session, setSession] = useState<Session | null>(null);
  const [showIntro, setShowIntro] = useState(false);
  const [loginReady, setLoginReady] = useState(false);

  const handleSuccess = useCallback(({ user, modeLabel }: LoginSuccessPayload) => {
    setSession({
      name: user.name,
      role: user.role,
      modeLabel,
      destination: homeForRole(user.role as AppRole),
    });
  }, []);

  /**
   * Tampilkan intro hanya pada kunjungan pertama di tab ini.
   * Flag baru disimpan saat intro selesai, sehingga refresh setelahnya
   * langsung menampilkan form login.
   */
  useEffect(() => {
    if (skipIntro || reduceMotion) {
      setShowIntro(false);
      setLoginReady(true);
      return;
    }

    let hasSeenIntro = false;
    try {
      hasSeenIntro = window.sessionStorage.getItem(INTRO_SEEN_KEY) === "1";
    } catch {
      // sessionStorage bisa diblokir; intro tetap ditampilkan.
    }

    if (hasSeenIntro) {
      setShowIntro(false);
      setLoginReady(true);
      return;
    }

    setShowIntro(true);
    setLoginReady(false);

    const timer = window.setTimeout(() => {
      try {
        window.sessionStorage.setItem(INTRO_SEEN_KEY, "1");
      } catch {
        // abaikan
      }
      setShowIntro(false);
      setLoginReady(true);
    }, INTRO_HOLD_MS);

    return () => window.clearTimeout(timer);
  }, [reduceMotion, skipIntro]);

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
        <motion.div
          initial={false}
          animate={loginReady ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
          transition={{
            duration: reduceMotion ? 0 : 0.55,
            ease: [0.22, 1, 0.36, 1],
            delay: reduceMotion ? 0 : 0.02,
          }}
          className="mb-5 flex items-center justify-center gap-3"
        >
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
        </motion.div>

        {/* Kartu login: muncul setelah intro, menyusut saat autentikasi berhasil */}
        <motion.div
          initial={false}
          animate={
            session
              ? { scale: 0.93, opacity: 0.12, y: 0, filter: "blur(6px)" }
              : loginReady
                ? { scale: 1, opacity: 1, y: 0, filter: "blur(0px)" }
                : { scale: 0.985, opacity: 0, y: 26, filter: "blur(0px)" }
          }
          transition={
            session
              ? { type: "spring", duration: 0.5, bounce: 0 }
              : {
                  duration: reduceMotion ? 0 : 0.6,
                  ease: [0.22, 1, 0.36, 1],
                  delay: reduceMotion ? 0 : 0.13,
                }
          }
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

        <motion.p
          initial={false}
          animate={loginReady ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
          transition={{
            duration: reduceMotion ? 0 : 0.5,
            ease: [0.22, 1, 0.36, 1],
            delay: reduceMotion ? 0 : 0.24,
          }}
          className="mt-4 text-center text-[10px] leading-relaxed tracking-wide text-lavender/60"
        >
          {company.name} &nbsp;|&nbsp; {company.location} &nbsp;|&nbsp; Telp: {company.phone}
        </motion.p>
      </div>

      <AnimatePresence>
        {showIntro && <LoginSplash key="rucola-splash" />}
      </AnimatePresence>

      <LoginSuccessOverlay
        show={session !== null}
        name={session?.name}
        role={session?.role}
        modeLabel={session?.modeLabel}
      />
    </>
  );
}
