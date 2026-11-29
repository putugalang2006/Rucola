import type { Config } from "tailwindcss";

/**
 * Palet warna diturunkan langsung dari LOGO RUCOLA FOOD SUPLIER:
 * - Charcoal / hitam pekat (latar logo)
 * - Deep Forest Green (aksen hijau pada lambang)
 * - Silver / ivory (teks lambang)
 *
 * Catatan: nama token lama (gold, champagne, lavender, royal, brand) tetap
 * dipertahankan sebagai ALIAS agar seluruh komponen tidak perlu diubah,
 * namun nilainya sudah mengikuti warna logo.
 */
const forest = {
  50: "#EAF3EE",
  100: "#CFE4D8",
  200: "#A9CFBB",
  300: "#7FB99C",
  400: "#4E9B78",
  500: "#35815F",
  600: "#2A6B4E",
  700: "#1E5B45",
  800: "#14402F",
  900: "#0F3023",
  950: "#08211A",
  DEFAULT: "#4E9B78",
};

const gold = forest; // alias: aksen hijau logo
const royal = forest; // alias: ungu lama -> hijau hutan
const brand = forest; // alias: brand lama -> hijau hutan

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Netral utama
        obsidian: "#0A0C0B",
        midnight: "#14181A",
        aubergine: "#1C2224",
        graphite: "#2A2D32",
        sand: "#3E4A44",

        // Aksen merek
        forest,
        sage: "#82937E",
        mist: "#9FA8A2",
        silver: "#DCE6DF",
        ivory: "#E9EDE9",

        // Alias (dialas ke warna logo)
        gold,
        champagne: "#DCE6DF",
        lavender: "#9FA8A2",
        royal,
        brand,
        slate: {
          50: "#0E1213",
          100: "#1C2224",
          200: "#2A3430",
          300: "#3E4A44",
          400: "#7A857F",
          500: "#9FA8A2",
          600: "#BEC7C0",
          700: "#D6DCD7",
          800: "#E4E9E4",
          900: "#E9EDE9",
          950: "#FFFFFF",
        },
        emerald: {
          50: "#0F2A1F",
          100: "#143829",
          200: "#1C4A36",
          300: "#276B4D",
          400: "#4E9B78",
          500: "#4E9B78",
          600: "#7FB99C",
          700: "#A9CFBB",
          800: "#CFE4D8",
          900: "#EAF3EE",
          950: "#052A1D",
        },
        amber: {
          50: "#2A1F0A",
          100: "#3A2A0D",
          200: "#5A431A",
          300: "#8A6A24",
          400: "#E0B84A",
          500: "#4E9B78",
          600: "#E0A93B",
          700: "#F3D08A",
          800: "#F5DCA8",
          900: "#FBF0CC",
        },
        red: {
          50: "#2A0F14",
          100: "#3A151C",
          200: "#7F2A36",
          300: "#B03A4A",
          400: "#E05A6A",
          500: "#F87171",
          600: "#EF4444",
          700: "#FCA5A5",
          800: "#FECACA",
          900: "#FEE2E2",
        },
        sky: {
          50: "#0C1C2A",
          100: "#12303F",
          400: "#38BDF8",
          500: "#7DD3FC",
          600: "#BAE6FD",
          700: "#E0F2FE",
        },
      },
      fontFamily: {
        sans: [
          "var(--font-sans)",
          "Plus Jakarta Sans",
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
        display: [
          "var(--font-display)",
          "Playfair Display",
          "Cinzel",
          "ui-serif",
          "Georgia",
          "serif",
        ],
      },
      boxShadow: {
        card: "0 1px 0 0 rgba(78, 155, 120, 0.10), 0 24px 48px -24px rgba(0, 0, 0, 0.85)",
        gold: "0 12px 32px -12px rgba(78, 155, 120, 0.45)",
        "gold-sm": "0 6px 18px -8px rgba(78, 155, 120, 0.35)",
        inset: "inset 0 1px 0 0 rgba(78, 155, 120, 0.10)",
      },
      backgroundImage: {
        "gold-gradient": "linear-gradient(90deg, #47906B 0%, #1E5B45 100%)",
        "royal-gradient": "linear-gradient(135deg, #1E5B45 0%, #0A0C0B 100%)",
        "royal-glow":
          "radial-gradient(circle at 50% 0%, rgba(30, 91, 69, 0.45) 0%, rgba(10, 12, 11, 0) 60%)",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0", transform: "translateY(6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "scale-in": {
          from: { opacity: "0", transform: "scale(0.97)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        shimmer: {
          "0%, 100%": { opacity: "0.55" },
          "50%": { opacity: "1" },
        },
        "aurora-a": {
          "0%, 100%": { transform: "translate3d(0, 0, 0) scale(1)" },
          "33%": { transform: "translate3d(4%, 5%, 0) scale(1.08)" },
          "66%": { transform: "translate3d(-3%, 2%, 0) scale(0.97)" },
        },
        "aurora-b": {
          "0%, 100%": { transform: "translate3d(0, 0, 0) scale(1.02)" },
          "40%": { transform: "translate3d(-4%, -4%, 0) scale(0.95)" },
          "75%": { transform: "translate3d(3%, 3%, 0) scale(1.1)" },
        },
        "aurora-c": {
          "0%, 100%": { transform: "translate3d(0, 0, 0) scale(0.98)" },
          "45%": { transform: "translate3d(5%, -4%, 0) scale(1.12)" },
          "80%": { transform: "translate3d(-2%, 3%, 0) scale(1)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.25s ease-out",
        "scale-in": "scale-in 0.18s ease-out",
        shimmer: "shimmer 2.4s ease-in-out infinite",
        "aurora-a": "aurora-a 18s ease-in-out infinite",
        "aurora-b": "aurora-b 20s ease-in-out infinite",
        "aurora-c": "aurora-c 16s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
