/**
 * Ambient motion background — organic emerald aurora untuk halaman login.
 *
 * Palet: dasar #0B1410, aksen #163828 dan #2E8B57.
 * Orb bergerak sangat halus (16-20 detik, infinite) dengan blur tinggi dan
 * opacity rendah (15-20%), lalu ditutup pola grid halus di lapisan atas.
 *
 * Semua animasi hanya memakai transform + opacity (GPU friendly) dan
 * menghormati `prefers-reduced-motion` lewat utility `motion-reduce:animate-none`.
 */
const ORBS = [
  {
    // #2E8B57 besar di kiri atas
    className:
      "aurora-orb absolute -left-[24%] -top-[30%] h-[68vmax] w-[68vmax] animate-aurora-a rounded-full opacity-[0.18] blur-[80px] mix-blend-screen motion-reduce:animate-none [animation-delay:-3s]",
    style: {
      backgroundImage:
        "radial-gradient(circle at 50% 50%, #2E8B57 0%, rgba(46,139,87,0.45) 32%, rgba(22,56,40,0) 70%)",
    },
  },
  {
    // #163828 lebar di kanan
    className:
      "aurora-orb absolute -right-[26%] top-[8%] h-[64vmax] w-[64vmax] animate-aurora-b rounded-full opacity-[0.16] blur-[90px] mix-blend-screen motion-reduce:animate-none [animation-delay:-11s]",
    style: {
      backgroundImage:
        "radial-gradient(circle at 50% 50%, #163828 0%, rgba(22,56,40,0.6) 38%, rgba(22,56,40,0) 72%)",
    },
  },
  {
    // emerald lembut di bawah
    className:
      "aurora-orb absolute -bottom-[32%] left-[10%] h-[56vmax] w-[56vmax] animate-aurora-c rounded-full opacity-[0.15] blur-[80px] mix-blend-screen motion-reduce:animate-none [animation-delay:-6s]",
    style: {
      backgroundImage:
        "radial-gradient(circle at 50% 50%, rgba(46,139,87,0.85) 0%, rgba(22,56,40,0.3) 40%, rgba(22,56,40,0) 70%)",
    },
  },
  {
    // kilau tipis di atas agar latar tidak flat
    className:
      "aurora-orb absolute left-[36%] -top-[34%] h-[48vmax] w-[48vmax] animate-aurora-a rounded-full opacity-[0.2] blur-[70px] mix-blend-screen motion-reduce:animate-none [animation-delay:-7s] [animation-duration:20s]",
    style: {
      backgroundImage:
        "radial-gradient(circle at 50% 50%, rgba(94,168,134,0.6) 0%, rgba(22,56,40,0.2) 45%, rgba(11,20,16,0) 70%)",
    },
  },
];

export default function AuroraBackground({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden bg-[#0B1410] ${className}`}
    >
      {ORBS.map((orb, index) => (
        <div key={index} className={orb.className} style={orb.style} />
      ))}

      {/* Vignette: menjaga kontras kartu login di tengah layar */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,rgba(11,20,16,0.72)_0%,rgba(11,20,16,0.28)_44%,rgba(11,20,16,0)_70%)]" />

      {/* Grid halus di atas orb */}
      <div className="aurora-grid absolute inset-0 opacity-[0.055]" />

      {/* Pelembut tepi atas & bawah */}
      <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#0B1410]/80 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#0B1410] via-[#0B1410]/60 to-transparent" />
    </div>
  );
}
