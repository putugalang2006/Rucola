"use client";

import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme } from "./ThemeProvider";

export default function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();
  const isLight = theme === "light";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isLight}
      aria-label={isLight ? "Aktifkan mode gelap" : "Aktifkan mode terang"}
      title={isLight ? "Ganti ke Dark Mode" : "Ganti ke Light Mode"}
      onClick={toggleTheme}
      className={cn(
        "relative inline-flex h-9 w-[68px] shrink-0 items-center rounded-full border border-gold/30 bg-aubergine/80 p-0 text-lavender shadow-inner transition-colors duration-200 hover:border-gold/60 focus:outline-none focus-visible:ring-4 focus-visible:ring-gold/20",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute left-[3px] top-[3px] h-[30px] w-[30px] rounded-full bg-gradient-to-br from-gold to-forest-700 shadow-[0_4px_12px_-4px_rgba(46,139,87,0.7)] transition-transform duration-300 ease-out",
          isLight ? "translate-x-0" : "translate-x-[32px]",
        )}
      />
      <Sun
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute left-[11px] top-1/2 h-3.5 w-3.5 -translate-y-1/2 transition-colors duration-200",
          isLight ? "text-white" : "text-lavender/70",
        )}
      />
      <Moon
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute right-[11px] top-1/2 h-3.5 w-3.5 -translate-y-1/2 transition-colors duration-200",
          isLight ? "text-lavender/70" : "text-white",
        )}
      />
    </button>
  );
}