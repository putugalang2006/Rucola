"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  BookOpen,
  LayoutDashboard,
  Loader2,
  LogOut,
  ReceiptText,
  ShoppingCart,
  ShieldCheck,
  Store,
  UserRound,
} from "lucide-react";
import { SessionUser } from "@/lib/jwt";
import { AppRole, ROLE_LABEL } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { COMPANY } from "@/lib/constants";
import CartProvider, { useCart } from "./CartProvider";
import DocumentPreviewProvider from "./DocumentPreview";
import ThemeProvider from "./ThemeProvider";
import ThemeToggle from "./ThemeToggle";
import ToastProvider from "./Toast";

type NavItem = {
  href: string;
  label: string;
  icon: typeof BookOpen;
  roles: AppRole[];
  /** Label alternatif khusus pelanggan. */
  customerLabel?: string;
};

const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["ADMIN"] },
  {
    href: "/katalog",
    label: "Katalog",
    icon: BookOpen,
    roles: ["ADMIN", "STAFF", "CUSTOMER"],
  },
  {
    href: "/order",
    label: "Order Baru",
    icon: ShoppingCart,
    roles: ["ADMIN", "STAFF", "CUSTOMER"],
    customerLabel: "Buat Pesanan",
  },
  {
    href: "/pesanan",
    label: "Pesanan Saya",
    icon: ReceiptText,
    roles: ["CUSTOMER"],
  },
  {
    href: "/profil",
    label: "Profil",
    icon: UserRound,
    roles: ["CUSTOMER"],
  },
  { href: "/transaksi", label: "Transaksi", icon: ReceiptText, roles: ["ADMIN", "STAFF"] },
];

function labelFor(item: NavItem, role: AppRole) {
  return role === "CUSTOMER" && item.customerLabel ? item.customerLabel : item.label;
}

function RoleBadge({ role, className }: { role: AppRole; className?: string }) {
  return (
    <span
      className={cn(
        "badge",
        role === "ADMIN"
          ? "border border-gold bg-forest-800 text-champagne"
          : role === "CUSTOMER"
            ? "border border-accent/45 bg-panel-deep text-success-text"
            : "border border-accent/35 bg-panel-deep text-success-text-muted",
        className
      )}
    >
      {role === "ADMIN" ? (
        <ShieldCheck className="h-3 w-3" />
      ) : role === "CUSTOMER" ? (
        <Store className="h-3 w-3" />
      ) : (
        <UserRound className="h-3 w-3" />
      )}
      {ROLE_LABEL[role]}
    </span>
  );
}

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export default function AppShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <CartProvider>
          <DocumentPreviewProvider>
            <Shell user={user}>{children}</Shell>
          </DocumentPreviewProvider>
        </CartProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

function Shell({ user, children }: { user: SessionUser; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { count, clearCart } = useCart();
  const [loggingOut, setLoggingOut] = useState(false);
  const reduceMotion = useReducedMotion();

  const navTransition = reduceMotion
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 420, damping: 36, mass: 0.8 };

  const navItems = NAV_ITEMS.filter((item) => item.roles.includes(user.role));
  const current = navItems.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
  );

  async function handleLogout() {
    setLoggingOut(true);
    try {
      clearCart();
      await fetch("/api/auth/logout", { method: "POST" });
      router.replace("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="min-h-screen bg-obsidian">
      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-accent/20 bg-sidebar/90 backdrop-blur-xl lg:flex">
        <div className="flex h-20 items-center gap-3 px-6">
          <div className="logo-mark-shell h-12 w-12 shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-mark.png"
              alt="Logo RUCOLA FOOD SUPLIER"
              className="h-full w-full object-contain drop-shadow-[0_8px_18px_rgba(0,0,0,0.65)]"
            />
          </div>
          <div className="min-w-0">
            <p className="font-display text-[15px] font-semibold uppercase leading-tight tracking-[0.14em] text-champagne">
              Rucola
            </p>
            <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-lavender">
              Food Suplier
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-2">
          <p className="px-3 pb-2 pt-3 text-[10px] font-bold uppercase tracking-widest text-lavender/60">
            Menu Utama
          </p>
          {navItems.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-200",
                  active
                    ? "text-gold"
                    : "text-lavender hover:bg-sidebar-hover hover:text-champagne"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="nav-active-desktop"
                    aria-hidden="true"
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-forest-800 to-transparent"
                    transition={navTransition}
                  />
                )}
                {active && (
                  <motion.span
                    layoutId="nav-active-bar"
                    aria-hidden="true"
                    className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-gold"
                    transition={navTransition}
                  />
                )}
                <span
                  className={cn(
                    "relative flex h-8 w-8 items-center justify-center rounded-lg transition",
                    active
                      ? "bg-forest-800 text-gold ring-1 ring-gold/40"
                      : "bg-accent/10 text-lavender group-hover:text-champagne"
                  )}
                >
                  <item.icon className="h-4 w-4" />
                </span>
                <span className="relative flex-1">{labelFor(item, user.role)}</span>
                {item.href === "/order" && count > 0 && (
                  <span className="relative flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1.5 text-[10px] font-bold text-on-accent">
                    {count}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-3">
          <div className="rounded-2xl border border-glow/15 bg-panel-deep p-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-gold to-forest-700 text-xs font-bold text-white">
                {initials(user.name)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-ivory">{user.name}</p>
                <p className="truncate text-[10px] text-lavender">{user.email}</p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <RoleBadge role={user.role} />
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="btn-ghost hover:text-red-400"
              >
                {loggingOut ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <LogOut className="h-3.5 w-3.5" />
                )}
                Keluar
              </button>
            </div>
          </div>
          <p className="mt-3 px-1 text-center text-[9px] leading-relaxed text-lavender/60">
            {COMPANY.name}
            <br />
            {COMPANY.location} &middot; {COMPANY.phone}
          </p>
        </div>
      </aside>

      {/* Konten */}
      <div className="app-canvas min-h-screen lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-accent/20 bg-sidebar/90 px-4 backdrop-blur-md lg:hidden">
          <div className="flex items-center gap-2.5">
            <div className="logo-mark-shell h-9 w-9 shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo-mark.png"
                alt="Logo RUCOLA"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <p className="font-display text-[13px] font-semibold uppercase tracking-[0.12em] text-champagne">
                Rucola
              </p>
              <p className="text-[9px] text-lavender">{current ? labelFor(current, user.role) : "Food Suplier"}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle className="lg:hidden" />
            <span className="hidden rounded-full border border-gold/30 bg-forest-800 px-2.5 py-1 text-[10px] font-bold text-champagne sm:inline-flex">
              {ROLE_LABEL[user.role]}
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-gold to-forest-700 text-[10px] font-bold text-white">
              {initials(user.name)}
            </div>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="rounded-lg p-2 text-lavender transition hover:bg-sidebar-hover hover:text-red-400"
              aria-label="Keluar"
            >
              {loggingOut ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogOut className="h-4 w-4" />
              )}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] px-4 pb-24 pt-5 sm:px-6 lg:px-8 lg:pb-10 lg:pt-8">
          {children}
        </main>
      </div>

      {/* Bottom nav mobile */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-accent/20 bg-sidebar/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
        <div
          className="mx-auto grid max-w-md px-2"
          style={{ gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))` }}
        >
          {navItems.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-semibold transition-colors duration-200",
                  active ? "text-gold" : "text-lavender/70 hover:text-champagne"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="nav-active-mobile"
                    aria-hidden="true"
                    className="absolute inset-x-4 top-0 h-0.5 rounded-full bg-gold"
                    transition={navTransition}
                  />
                )}
                <motion.span
                  className="relative"
                  animate={{ scale: active && !reduceMotion ? 1.08 : 1, y: active && !reduceMotion ? -1 : 0 }}
                  transition={navTransition}
                >
                  <item.icon className={cn("h-5 w-5", active && "stroke-[2.4]")} />
                  {item.href === "/order" && count > 0 && (
                    <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[9px] font-bold text-on-accent">
                      {count}
                    </span>
                  )}
                </motion.span>
                {labelFor(item, user.role)}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
