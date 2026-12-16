import { AlertCircle, CheckCircle2, Clock, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export type OrderStatusLike = {
  paymentStatus: string;
  cancelStatus?: string | null;
};

/**
 * Badge status pesanan yang dipakai bersama oleh halaman Pelanggan & Admin.
 * - APPROVED  -> Dibatalkan (merah)
 * - PENDING   -> Menunggu Konfirmasi (biru)
 * - lainnya   -> status pembayaran (Lunas / Belum Lunas)
 */
export default function OrderStatusBadge({
  order,
  className,
}: {
  order: OrderStatusLike;
  className?: string;
}) {
  if (order.cancelStatus === "APPROVED") {
    return (
      <span
        className={cn(
          "badge shrink-0 border border-red-400/45 bg-red-500/15 text-red-400",
          className
        )}
      >
        <XCircle className="h-3 w-3" />
        Dibatalkan
      </span>
    );
  }

  if (order.cancelStatus === "PENDING") {
    return (
      <span
        className={cn(
          "badge shrink-0 border border-sky-400/40 bg-sky-500/10 text-sky-500",
          className
        )}
      >
        <Clock className="h-3 w-3" />
        Menunggu Konfirmasi
      </span>
    );
  }

  const paid = order.paymentStatus === "LUNAS";
  return (
    <span
      className={cn(
        "badge shrink-0",
        paid
          ? "border border-gold/30 bg-success-surface text-champagne"
          : "border border-amber-400/40 bg-amber-100 text-amber-400",
        className
      )}
    >
      {paid ? <CheckCircle2 className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
      {paid ? "Lunas" : "Belum Lunas"}
    </span>
  );
}