/**
 * Template route group (app) — di-remount Next.js pada setiap perpindahan menu,
 * jadi animasi masuk di bawah ini otomatis berjalan tiap pindah halaman.
 * Hanya opacity + transform (tanpa filter) agar tetap 60fps.
 */
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
