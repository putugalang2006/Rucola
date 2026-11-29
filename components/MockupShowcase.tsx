"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  Eye,
  EyeOff,
  LayoutDashboard,
  Lock,
  LogIn,
  ShoppingCart,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

const SCREENS = [
  { id: "login", label: "Halaman Login", src: "/login?preview=1", icon: LogIn },
  {
    id: "dashboard",
    label: "Dashboard Keuangan",
    src: "/dashboard",
    icon: LayoutDashboard,
  },
  { id: "katalog", label: "Katalog Produk", src: "/katalog", icon: BookOpen },
  { id: "order", label: "Order Baru", src: "/order", icon: ShoppingCart },
] as const;

type MockupScreen = (typeof SCREENS)[number];

const DESKTOP_W = 1440;
const DESKTOP_H = 900;
const PHONE_W = 390;
const PHONE_H = 844;

/** Skala iframe mengikuti lebar kontainer agar tampilan selalu utuh. */
function useFitScale(designWidth: number) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(0.5);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const update = () => {
      if (element.clientWidth > 0) setScale(element.clientWidth / designWidth);
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);

    return () => observer.disconnect();
  }, [designWidth]);

  return { ref, scale };
}

function BrowserFrame({ src, title }: { src: string; title: string }) {
  const { ref, scale } = useFitScale(DESKTOP_W);
  const url = `rucola-foods.id${src.split("?")[0]}`;

  return (
    <div className="relative">
      <div className="relative rounded-[24px] border border-white/10 bg-gradient-to-b from-[#22322B] via-[#101B16] to-[#0A120E] p-2 shadow-[0_70px_140px_-50px_rgba(0,0,0,0.95)] sm:rounded-[28px] sm:p-3.5">
        {/* Chrome browser */}
        <div className="mb-1.5 flex items-center gap-2 px-1 sm:mb-2.5">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#F45B52] sm:h-2.5 sm:w-2.5" />
            <span className="h-2 w-2 rounded-full bg-[#F5BF4F] sm:h-2.5 sm:w-2.5" />
            <span className="h-2 w-2 rounded-full bg-[#3FCF5A] sm:h-2.5 sm:w-2.5" />
          </div>

          <div className="mx-auto flex h-5 w-full max-w-[400px] items-center justify-center gap-1.5 rounded-full bg-black/45 px-3 ring-1 ring-white/5 sm:h-6">
            <Lock className="h-2.5 w-2.5 text-lavender/50" />
            <span className="truncate text-[8px] font-medium tracking-wide text-lavender/70 sm:text-[10px]">
              {url}
            </span>
          </div>

          <div className="w-8 shrink-0 sm:w-10" />
        </div>

        {/* Layar */}
        <div
          ref={ref}
          className="relative aspect-[1440/900] w-full overflow-hidden rounded-[12px] bg-[#0B1410] ring-1 ring-black/70 sm:rounded-[14px]"
        >
          <iframe
            src={src}
            title={title}
            className="absolute left-0 top-0 origin-top-left border-0 bg-[#0B1410]"
            style={{
              width: DESKTOP_W,
              height: DESKTOP_H,
              transform: `scale(${scale})`,
            }}
          />
          <div className="pointer-events-none absolute inset-0 rounded-[12px] bg-gradient-to-tr from-transparent via-white/[0.02] to-white/[0.06] sm:rounded-[14px]" />
        </div>
      </div>

      {/* Base laptop */}
      <div className="mx-auto h-2.5 w-[66%] rounded-b-[14px] bg-gradient-to-b from-[#1B2924] to-[#0B1410] sm:h-3.5" />
      <div className="mx-auto h-1.5 w-[46%] rounded-b-full bg-black/60 blur-[2px]" />
    </div>
  );
}

function PhoneFrame({
  src,
  title,
  widthClass = "w-[176px] sm:w-[204px]",
}: {
  src: string;
  title: string;
  widthClass?: string;
}) {
  const { ref, scale } = useFitScale(PHONE_W);

  return (
    <div className={cn("relative drop-shadow-[0_40px_70px_rgba(0,0,0,0.85)]", widthClass)}>
      <div className="relative rounded-[40px] border border-white/10 bg-gradient-to-b from-[#33453D] via-[#16221D] to-[#0A120E] p-[7px] sm:rounded-[46px] sm:p-2">
        {/* Tombol fisik */}
        <span className="absolute -left-[3px] top-[86px] h-7 w-[3px] rounded-full bg-white/15 sm:top-[96px] sm:h-8" />
        <span className="absolute -left-[3px] top-[128px] h-10 w-[3px] rounded-full bg-white/15 sm:top-[142px] sm:h-12" />
        <span className="absolute -right-[3px] top-[104px] h-14 w-[3px] rounded-full bg-white/15 sm:top-[116px] sm:h-16" />

        <div
          ref={ref}
          className="relative aspect-[390/844] w-full overflow-hidden rounded-[34px] bg-[#0B1410] ring-1 ring-black/80 sm:rounded-[38px]"
        >
          <iframe
            src={src}
            title={title}
            className="absolute left-0 top-0 origin-top-left border-0 bg-[#0B1410]"
            style={{
              width: PHONE_W,
              height: PHONE_H,
              transform: `scale(${scale})`,
            }}
          />
          {/* Dynamic island */}
          <div className="pointer-events-none absolute left-1/2 top-1.5 h-4 w-[52px] -translate-x-1/2 rounded-full bg-black/85 sm:h-[18px] sm:w-[58px]" />
          <div className="pointer-events-none absolute inset-0 rounded-[34px] bg-gradient-to-tr from-transparent via-white/[0.02] to-white/[0.05] sm:rounded-[38px]" />
        </div>
      </div>
    </div>
  );
}

export default function MockupShowcase() {
  const [screenId, setScreenId] = useState<MockupScreen["id"]>("dashboard");
  const [hideUI, setHideUI] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "h" || event.metaKey || event.ctrlKey) return;
      const target = event.target as HTMLElement | null;
      if (target && /^(input|textarea|select)$/i.test(target.tagName)) return;
      setHideUI((value) => !value);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const activeScreen = SCREENS.find((item) => item.id === screenId) ?? SCREENS[1];

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#070D0A] text-ivory">
      {/* Ambient spotlight */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute -top-[38vh] left-1/2 h-[78vmax] w-[78vmax] -translate-x-1/2 rounded-full opacity-70 blur-[120px]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 50% 50%, rgba(46,139,87,0.20) 0%, rgba(20,56,40,0.10) 42%, rgba(7,13,10,0) 72%)",
          }}
        />
        <div
          className="absolute -bottom-[46vh] -left-[18vw] h-[66vmax] w-[66vmax] rounded-full opacity-60 blur-[130px]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 50% 50%, rgba(20,56,40,0.34) 0%, rgba(7,13,10,0) 70%)",
          }}
        />
        <div
          className="absolute -right-[22vw] top-[26vh] h-[56vmax] w-[56vmax] rounded-full opacity-50 blur-[130px]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 50% 50%, rgba(29,78,56,0.26) 0%, rgba(7,13,10,0) 72%)",
          }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(7,13,10,0)_28%,rgba(7,13,10,0.82)_100%)]" />
      </div>

      {/* Kontrol hide UI */}
      <button
        type="button"
        onClick={() => setHideUI((value) => !value)}
        title={hideUI ? "Tampilkan kontrol (H)" : "Sembunyikan kontrol (H)"}
        aria-label={hideUI ? "Tampilkan kontrol" : "Sembunyikan kontrol"}
        className={cn(
          "fixed right-4 top-4 z-50 inline-flex items-center gap-2 rounded-full border backdrop-blur-xl transition-all duration-300",
          hideUI
            ? "border-white/5 bg-[#070D0A]/30 p-2.5 text-lavender/40 opacity-25 hover:opacity-100 hover:text-champagne"
            : "border-[#2E8B57]/25 bg-[#0B1410]/80 px-3.5 py-2 text-[11px] font-semibold text-lavender hover:border-[#2E8B57]/50 hover:text-champagne"
        )}
      >
        {hideUI ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
        {!hideUI && "Sembunyikan UI"}
      </button>

      <div className="relative mx-auto w-full max-w-[1360px] px-5 pb-28 pt-12 sm:px-8 sm:pt-16 lg:px-12">
        {/* Judul presentasi */}
        <header className="text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#2E8B57]/25 bg-[#0B1410]/60 px-3.5 py-1.5 text-[9px] font-bold uppercase tracking-[0.28em] text-[#8FC7AA] backdrop-blur-sm sm:text-[10px]">
            <Sparkles className="h-3 w-3" />
            Showcase
          </span>

          <h1 className="mx-auto mt-6 max-w-4xl font-display text-3xl font-semibold leading-[1.08] tracking-[0.01em] text-ivory sm:text-5xl lg:text-[64px]">
            RUCOLA FOOD SUPLIER
          </h1>

          <div className="mx-auto mt-5 h-px w-24 bg-gradient-to-r from-transparent via-[#2E8B57] to-transparent sm:w-32" />

          <p className="mx-auto mt-4 max-w-2xl text-[13px] leading-relaxed text-lavender sm:text-base">
            Sistem Manajemen Order &amp; Keuangan B2B
          </p>
        </header>

        {/* Switcher */}
        <div
          className={cn(
            "mt-8 transition-all duration-500",
            hideUI && "pointer-events-none -translate-y-2 opacity-0"
          )}
        >
          <div className="flex justify-center">
            <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-[#2E8B57]/20 bg-[#0B1410]/70 p-1.5 backdrop-blur-xl sm:gap-2 sm:p-2">
              {SCREENS.map((screen) => {
                const isActive = screen.id === screenId;
                return (
                  <button
                    key={screen.id}
                    type="button"
                    onClick={() => setScreenId(screen.id)}
                    aria-pressed={isActive}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-xl px-3 py-2 text-[11px] font-semibold transition-all duration-200 sm:px-4 sm:text-xs",
                      isActive
                        ? "border border-[#2E8B57]/60 bg-gradient-to-r from-[#2E8B57] to-[#14402F] text-ivory shadow-[0_12px_28px_-14px_rgba(46,139,87,0.9)]"
                        : "border border-transparent text-lavender hover:bg-[#0F1A15] hover:text-champagne"
                    )}
                  >
                    <screen.icon className="h-3.5 w-3.5" />
                    {screen.label}
                  </button>
                );
              })}
            </div>
          </div>

          <p className="mt-3 text-center text-[10px] text-lavender/45">
            Bingkai interaktif — klik di dalam layar untuk menjelajah. Tekan{" "}
            <kbd className="rounded border border-white/10 bg-white/5 px-1 py-0.5 font-sans text-[9px] text-lavender/70">
              H
            </kbd>{" "}
            untuk menyembunyikan kontrol.
          </p>
        </div>

        {/* Multi-device */}
        <div className="relative mx-auto mt-12 max-w-[1120px] sm:mt-16">
          <div className="pointer-events-none absolute inset-x-6 -bottom-10 h-40 rounded-[50%] bg-[#2E8B57]/12 blur-[80px]" />

          <BrowserFrame src={activeScreen.src} title={activeScreen.label} />

          {/* Layar kecil: pratinjau mobile tampil penuh di bawah laptop */}
          <div className="mt-8 flex justify-center sm:hidden">
            <PhoneFrame
              src={activeScreen.src}
              title={`${activeScreen.label} — tampilan mobile`}
              widthClass="w-[248px]"
            />
          </div>

          <div className="absolute -bottom-6 right-0 z-20 translate-x-1 sm:-bottom-10 sm:-right-3 lg:-bottom-14 lg:right-2">
            <div className="hidden sm:block">
              <PhoneFrame
                src={activeScreen.src}
                title={`${activeScreen.label} — tampilan mobile`}
              />
            </div>
          </div>
        </div>

        {/* Caption */}
        <div
          className={cn(
            "mt-20 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[9px] uppercase tracking-[0.22em] text-lavender/45 transition-opacity duration-500 sm:mt-24 sm:text-[10px]",
            hideUI && "pointer-events-none opacity-0"
          )}
        >
          <span>Desktop · 1440 × 900</span>
          <span className="hidden h-3 w-px bg-white/10 sm:block" />
          <span className="hidden sm:block">Mobile · 390 × 844</span>
          <span className="hidden h-3 w-px bg-white/10 sm:block" />
          <a
            href={activeScreen.src}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[#8FC7AA] transition hover:text-ivory"
          >
            Buka halaman
            <ArrowUpRight className="h-3 w-3" />
          </a>
        </div>
      </div>
    </div>
  );
}
