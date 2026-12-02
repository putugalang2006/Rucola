"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  FileText,
  FilterX,
  Loader2,
  Plus,
  ReceiptText,
  Search,
  Trash2,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import { downloadInvoicePdf, InvoiceOrder } from "@/lib/invoice-pdf";
import {
  cn,
  formatDate,
  formatDateTime,
  formatQty,
  formatRupiah,
  toDateInputValue,
} from "@/lib/utils";
import { PAYMENT_METHOD_LABEL } from "@/lib/constants";
import OrderStatusBadge from "./OrderStatusBadge";
import { useToast } from "./Toast";

type OrderItem = {
  id: string;
  productName: string;
  unit: string;
  price: number;
  quantity: number;
  subtotal: number;
};

type Order = Omit<InvoiceOrder, "items"> & {
  id: string;
  items: OrderItem[];
  cancelStatus: "NONE" | "PENDING" | "APPROVED" | "REJECTED";
  cancelReason: string | null;
  cancelRequestedAt: string | null;
  cancelReviewedAt: string | null;
  cancelReviewedBy: string | null;
};

export default function TransaksiClient({ isAdmin }: { isAdmin: boolean }) {
  const { toast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [status, setStatus] = useState("ALL");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Order | null>(null);
  const [pendingCancelReview, setPendingCancelReview] = useState<Order | null>(null);
  const [reviewingCancel, setReviewingCancel] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      if (status !== "ALL") params.set("status", status);
      if (search.trim()) params.set("search", search.trim());

      const response = await fetch(`/api/orders?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Gagal memuat transaksi.");
      setOrders(data.orders);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat transaksi.");
    } finally {
      setLoading(false);
    }
  }, [from, to, status, search]);

  useEffect(() => {
    const timer = window.setTimeout(loadOrders, 300);
    return () => window.clearTimeout(timer);
  }, [loadOrders]);

  const summary = useMemo(() => {
    const active = orders.filter((order) => order.cancelStatus !== "APPROVED");
    const total = active.reduce((sum, order) => sum + order.totalAmount, 0);
    const unpaid = active.filter((order) => order.paymentStatus === "BELUM_LUNAS");
    return {
      count: orders.length,
      total,
      unpaidCount: unpaid.length,
      unpaidAmount: unpaid.reduce((sum, order) => sum + order.totalAmount, 0),
    };
  }, [orders]);

  const hasFilter = Boolean(search || from || to || status !== "ALL");

  function resetFilters() {
    setSearch("");
    setFrom("");
    setTo("");
    setStatus("ALL");
  }

  function setQuickRange(days: number) {
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - (days - 1));
    setFrom(toDateInputValue(start));
    setTo(toDateInputValue(end));
  }

  async function markAsPaid(order: Order) {
    setUpdatingId(order.id);
    try {
      const response = await fetch(`/api/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentStatus: "LUNAS" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Gagal mengubah status.");
      setOrders((current) =>
        current.map((item) => (item.id === order.id ? { ...item, ...data.order } : item))
      );
      toast(`${order.invoiceNumber} ditandai LUNAS.`);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Gagal mengubah status.", "error");
    } finally {
      setUpdatingId(null);
    }
  }

  async function printPdf(order: Order) {
    try {
      await downloadInvoicePdf(order);
      toast(`Nota ${order.invoiceNumber} diunduh.`);
    } catch {
      toast("Gagal membuat PDF nota.", "error");
    }
  }

  async function reviewCancellation(approved: boolean) {
    if (!pendingCancelReview) return;
    setReviewingCancel(true);
    try {
      const response = await fetch(`/api/orders/${pendingCancelReview.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: approved ? "approve-cancel" : "reject-cancel" }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Gagal memproses permintaan pembatalan.");
      }
      setOrders((current) =>
        current.map((item) => (item.id === data.order.id ? { ...item, ...data.order } : item))
      );
      toast(
        approved
          ? `Pembatalan ${pendingCancelReview.invoiceNumber} dikonfirmasi. Pesanan ditandai Dibatalkan.`
          : `Permintaan pembatalan ${pendingCancelReview.invoiceNumber} ditolak.`
      );
      setPendingCancelReview(null);
    } catch (err) {
      toast(
        err instanceof Error ? err.message : "Gagal memproses permintaan pembatalan.",
        "error"
      );
    } finally {
      setReviewingCancel(false);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;

    const order = pendingDelete;
    setDeletingId(order.id);
    try {
      const response = await fetch(`/api/orders/${order.id}`, { method: "DELETE" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Gagal menghapus transaksi.");

      setOrders((current) => current.filter((item) => item.id !== order.id));
      if (expandedId === order.id) setExpandedId(null);
      setPendingDelete(null);
      toast(`Transaksi ${order.invoiceNumber} dihapus permanen.`, "info");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Gagal menghapus transaksi.", "error");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-gold">
            <ReceiptText className="h-3.5 w-3.5" />
            Arsip Penjualan
          </div>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-ivory sm:text-3xl">
            Riwayat Transaksi
          </h1>
          <p className="mt-1 text-sm text-lavender">
            Cari transaksi lama, cetak ulang nota, dan pantau status pembayaran.
          </p>
        </div>
        <Link href="/order" className="btn-primary self-start sm:self-auto">
          <Plus className="h-4 w-4" />
          Order Baru
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
        <div className="card card-lift anim-rise px-3 py-3 sm:px-4">
          <p className="text-lg font-bold tabular-nums text-ivory sm:text-xl">{summary.count}</p>
          <p className="text-[10px] font-medium text-lavender sm:text-[11px]">Transaksi tampil</p>
        </div>
        <div className="card card-lift anim-rise px-3 py-3 sm:px-4" style={{ animationDelay: "50ms" }}>
          <p className="truncate text-lg font-bold tabular-nums text-gold sm:text-xl">
            {formatRupiah(summary.total)}
          </p>
          <p className="text-[10px] font-medium text-lavender sm:text-[11px]">Total nilai</p>
        </div>
        <div className="card card-lift anim-rise col-span-2 px-3 py-3 sm:col-span-1 sm:px-4" style={{ animationDelay: "100ms" }}>
          <p className="truncate text-lg font-bold tabular-nums text-amber-400 sm:text-xl">
            {formatRupiah(summary.unpaidAmount)}
          </p>
          <p className="text-[10px] font-medium text-lavender sm:text-[11px]">
            Piutang ({summary.unpaidCount})
          </p>
        </div>
      </div>

      <div className="card anim-rise p-3 sm:p-4" style={{ animationDelay: "90ms" }}>
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-end">
          <div className="flex-1">
            <label className="label" htmlFor="search-order">Cari</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-lavender/60" />
              <input
                id="search-order"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Nomor invoice atau nama pelanggan..."
                className="input pl-10"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5 lg:w-72">
            <div>
              <label className="label" htmlFor="from-date">Dari</label>
              <input
                id="from-date"
                type="date"
                value={from}
                onChange={(event) => setFrom(event.target.value)}
                className="input text-xs"
              />
            </div>
            <div>
              <label className="label" htmlFor="to-date">Sampai</label>
              <input
                id="to-date"
                type="date"
                value={to}
                onChange={(event) => setTo(event.target.value)}
                className="input text-xs"
              />
            </div>
          </div>
          <div className="lg:w-44">
            <label className="label" htmlFor="status-filter">Status</label>
            <select
              id="status-filter"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="input"
            >
              <option value="ALL">Semua status</option>
              <option value="LUNAS">Lunas</option>
              <option value="BELUM_LUNAS">Belum Lunas</option>
            </select>
          </div>
          {hasFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="btn-secondary lg:mb-0"
              title="Reset filter"
            >
              <FilterX className="h-4 w-4" />
              Reset
            </button>
          )}
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={() => setQuickRange(1)} className="btn-ghost">
            Hari ini
          </button>
          <button type="button" onClick={() => setQuickRange(7)} className="btn-ghost">
            7 hari
          </button>
          <button type="button" onClick={() => setQuickRange(30)} className="btn-ghost">
            30 hari
          </button>
          <button
            type="button"
            onClick={() => {
              const now = new Date();
              setFrom(toDateInputValue(new Date(now.getFullYear(), now.getMonth(), 1)));
              setTo(toDateInputValue(now));
            }}
            className="btn-ghost"
          >
            Bulan ini
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-300/40 bg-red-50 px-4 py-3 text-sm text-red-400">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span className="flex-1">{error}</span>
          <button
            type="button"
            onClick={loadOrders}
            className="rounded-lg border border-red-300/40 px-2.5 py-1 text-xs font-semibold hover:bg-red-100"
          >
            Coba lagi
          </button>
        </div>
      )}

      {loading ? (
        <div className="card space-y-1 p-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="flex animate-pulse items-center gap-3 rounded-xl p-3">
              <div className="h-9 w-9 rounded-lg bg-[#1C2224]" />
              <div className="flex-1 space-y-1.5">
                <div className="h-3 w-1/4 rounded bg-[#1C2224]" />
                <div className="h-2.5 w-1/3 rounded bg-[#1C2224]" />
              </div>
              <div className="h-3 w-20 rounded bg-[#1C2224]" />
            </div>
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="card flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-gold/20 bg-[#1C2224] text-gold/60">
            <FileText className="h-6 w-6" />
          </div>
          <p className="mt-4 text-sm font-semibold text-ivory">Belum ada transaksi</p>
          <p className="mt-1 max-w-xs text-xs text-lavender">
            {hasFilter
              ? "Tidak ada transaksi yang cocok dengan filter. Coba ubah rentang tanggal atau status."
              : "Transaksi yang Anda buat akan muncul di sini."}
          </p>
          {hasFilter ? (
            <button type="button" onClick={resetFilters} className="btn-secondary mt-4">
              Reset filter
            </button>
          ) : (
            <Link href="/order" className="btn-primary mt-4">
              <Plus className="h-4 w-4" />
              Buat Order Pertama
            </Link>
          )}
        </div>
      ) : (
        <>
          {/* Desktop */}
          <div className="card anim-rise hidden overflow-hidden lg:block" style={{ animationDelay: "140ms" }}>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-[#2E8B57]/15 bg-[#0E1712] text-[10px] font-bold uppercase tracking-wider text-gold">
                    <th className="px-4 py-3">Invoice / Tanggal</th>
                    <th className="px-4 py-3">Pelanggan</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3">Metode</th>
                    <th className="px-4 py-3 text-center">Status</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => {
                    const expanded = expandedId === order.id;
                    return (
                      <OrderRows
                        key={order.id}
                        order={order}
                        expanded={expanded}
                        isAdmin={isAdmin}
                        updating={updatingId === order.id}
                        deleting={deletingId === order.id}
                        onToggle={() => setExpandedId(expanded ? null : order.id)}
                        onPrint={() => printPdf(order)}
                        onMarkPaid={() => markAsPaid(order)}
                        onReviewCancel={() => setPendingCancelReview(order)}
                        onDelete={() => setPendingDelete(order)}
                      />
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="border-t border-[#2E8B57]/15 bg-[#0E1712]/70 px-4 py-2.5 text-[11px] text-lavender">
              Menampilkan <strong className="text-ivory">{orders.length}</strong> transaksi
              {hasFilter && " sesuai filter"}
            </div>
          </div>

          {/* Mobile */}
          <div className="grid gap-2.5 sm:grid-cols-2 lg:hidden">
            {orders.map((order, index) => {
              const expanded = expandedId === order.id;
              return (
                <div
                  key={order.id}
                  style={{ animationDelay: `${Math.min(index, 10) * 35}ms` }}
                  className="card card-lift anim-rise overflow-hidden hover:bg-emerald-950/25"
                >
                  <div className="p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[11px] font-bold uppercase tracking-wide text-gold">
                          {order.invoiceNumber}
                        </p>
                        <p className="mt-0.5 text-[10px] text-lavender/60">
                          {formatDateTime(order.createdAt)}
                        </p>
                      </div>
                      <OrderStatusBadge order={order} />
                    </div>

                    <p className="mt-2 truncate text-sm font-semibold text-ivory">
                      {order.customerName}
                    </p>
                    <div className="mt-1.5 flex items-end justify-between gap-2">
                      <div>
                        <p className="text-base font-bold text-gold">
                          {formatRupiah(order.totalAmount)}
                        </p>
                        <p className="text-[10px] text-lavender/60">
                          {PAYMENT_METHOD_LABEL[order.paymentMethod] ?? order.paymentMethod} &middot;{" "}
                          {order.items.length} item
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setExpandedId(expanded ? null : order.id)}
                        className="btn-ghost"
                      >
                        {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                        Detail
                      </button>
                    </div>

                    {!expanded && order.cancelStatus !== "NONE" && order.cancelReason && (
                      <div
                        className={cn(
                          "mt-2.5 rounded-lg border px-2.5 py-2 text-[10px] leading-relaxed",
                          order.cancelStatus === "APPROVED"
                            ? "border-red-400/20 bg-red-500/10 text-red-200/90"
                            : order.cancelStatus === "PENDING"
                              ? "border-sky-400/25 bg-sky-500/10 text-sky-200/90"
                              : "border-amber-400/25 bg-amber-500/10 text-amber-200/90"
                        )}
                      >
                        <span className="font-semibold">Alasan pembatalan: </span>
                        <span className="line-clamp-3" title={order.cancelReason}>
                          “{order.cancelReason}”
                        </span>
                        {order.cancelStatus === "PENDING" && (
                          <span className="mt-0.5 block text-[9px] opacity-75">
                            Menunggu konfirmasi Admin
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {expanded && (
                    <div className="border-t border-white/5 bg-[#16201C]/60 px-3.5 py-3">
                      <OrderDetail order={order} />
                    </div>
                  )}

                  <div className="flex gap-2 border-t border-white/5 p-2.5">
                    <button
                      type="button"
                      onClick={() => printPdf(order)}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-gold/20 bg-[#14181A] px-2 py-2 text-[11px] font-semibold text-lavender transition-colors duration-150 hover:border-[#2E8B57]/45 hover:bg-emerald-950/40 hover:text-champagne"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Cetak PDF
                    </button>
                    {isAdmin && order.cancelStatus === "PENDING" && (
                      <button
                        type="button"
                        onClick={() => setPendingCancelReview(order)}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-500/10 px-2 py-2 text-[11px] font-semibold text-sky-300 transition-colors duration-150 hover:border-sky-400/60 hover:bg-sky-500/20 hover:text-sky-200"
                      >
                        <Clock className="h-3.5 w-3.5" />
                        Tinjau Pembatalan
                      </button>
                    )}
                    {isAdmin &&
                      order.paymentStatus !== "LUNAS" &&
                      order.cancelStatus !== "APPROVED" &&
                      order.cancelStatus !== "PENDING" && (
                        <button
                          type="button"
                          onClick={() => markAsPaid(order)}
                          disabled={updatingId === order.id}
                          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-[#4E9B78] to-[#1E5B45] px-2 py-2 text-[11px] font-semibold text-white transition-all duration-150 hover:brightness-110 hover:shadow-[0_8px_20px_-10px_rgba(46,139,87,0.85)] active:scale-[0.97] disabled:opacity-60"
                        >
                          {updatingId === order.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                          Tandai Lunas
                        </button>
                      )}
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => setPendingDelete(order)}
                        disabled={deletingId === order.id}
                        title="Hapus transaksi (khusus Admin)"
                        aria-label={`Hapus transaksi ${order.invoiceNumber}`}
                        className="flex shrink-0 items-center justify-center rounded-lg border border-red-400/25 bg-red-500/10 px-3 py-2 text-red-300 transition-colors duration-150 hover:border-red-400/50 hover:bg-red-500/20 hover:text-red-200 active:scale-[0.97] disabled:opacity-60"
                      >
                        {deletingId === order.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {pendingDelete && (
        <div className="anim-fade fixed inset-0 z-[75] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="anim-pop w-full max-w-sm rounded-2xl border border-red-400/20 bg-[#14181A] p-5 shadow-card">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-500/15 text-red-400">
              <Trash2 className="h-5 w-5" />
            </div>
            <h3 className="mt-3 text-base font-bold tracking-tight text-ivory">
              Hapus riwayat transaksi?
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-lavender">
              Nota <strong className="text-ivory">{pendingDelete.invoiceNumber}</strong> —{" "}
              <strong className="text-ivory">{pendingDelete.customerName}</strong> (
              <span className="tabular-nums">{formatRupiah(pendingDelete.totalAmount)}</span>) akan
              dihapus permanen beserta rincian itemnya. Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                disabled={deletingId !== null}
                className="btn-secondary flex-1"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => void confirmDelete()}
                disabled={deletingId !== null}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
              >
                {deletingId !== null ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingCancelReview && (
        <div className="anim-fade fixed inset-0 z-[75] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="anim-pop w-full max-w-md rounded-2xl border border-red-400/20 bg-[#14181A] p-5 shadow-card">
            <div className="flex items-start justify-between gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-500/15 text-red-400">
                <XCircle className="h-5 w-5" />
              </div>
              <button
                type="button"
                onClick={() => setPendingCancelReview(null)}
                disabled={reviewingCancel}
                className="rounded-lg p-2 text-lavender/60 hover:bg-aubergine hover:text-champagne disabled:opacity-60"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <h3 className="mt-3 text-base font-bold tracking-tight text-ivory">
              Konfirmasi Pembatalan Pesanan
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-lavender">
              Nota <strong className="text-ivory">{pendingCancelReview.invoiceNumber}</strong> —{" "}
              <strong className="text-ivory">{pendingCancelReview.customerName}</strong> (
              <span className="tabular-nums">{formatRupiah(pendingCancelReview.totalAmount)}</span>)
              meminta pembatalan pesanan.
            </p>
            <div className="mt-3 rounded-xl border border-sky-400/25 bg-sky-500/10 px-3 py-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-sky-300/80">
                Alasan pembatalan
              </p>
              <p className="mt-1 text-xs leading-relaxed text-sky-100">
                “{pendingCancelReview.cancelReason}”
              </p>
              {pendingCancelReview.cancelRequestedAt && (
                <p className="mt-1 text-[10px] text-sky-300/70">
                  Diajukan {formatDateTime(pendingCancelReview.cancelRequestedAt)}
                </p>
              )}
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-lavender">
              Jika dikonfirmasi, status pesanan menjadi{" "}
              <strong className="text-red-300">Dibatalkan</strong> dan riwayat transaksi tetap
              tersimpan. Pesanan yang dibatalkan tidak dihitung sebagai omzet maupun piutang.
            </p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => void reviewCancellation(false)}
                disabled={reviewingCancel}
                className="btn-secondary flex-1"
              >
                Tolak
              </button>
              <button
                type="button"
                onClick={() => void reviewCancellation(true)}
                disabled={reviewingCancel}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
              >
                {reviewingCancel ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <XCircle className="h-4 w-4" />
                )}
                Ya, Batalkan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function OrderRows({
  order,
  expanded,
  isAdmin,
  updating,
  deleting,
  onToggle,
  onPrint,
  onMarkPaid,
  onReviewCancel,
  onDelete,
}: {
  order: Order;
  expanded: boolean;
  isAdmin: boolean;
  updating: boolean;
  deleting: boolean;
  onToggle: () => void;
  onPrint: () => void;
  onMarkPaid: () => void;
  onReviewCancel: () => void;
  onDelete: () => void;
}) {
  return (
    <>
      <tr className="border-b border-white/5 text-sm transition-colors duration-200 hover:bg-emerald-950/30">
        <td className="px-4 py-3">
          <button type="button" onClick={onToggle} className="group text-left">
            <span className="flex items-center gap-1.5 text-[11px] font-bold text-gold">
              {order.invoiceNumber}
              {expanded ? (
                <ChevronUp className="h-3 w-3 text-lavender/60" />
              ) : (
                <ChevronDown className="h-3 w-3 text-lavender/40 group-hover:text-champagne" />
              )}
            </span>
            <span className="mt-0.5 block text-[10px] text-lavender/60">
              {formatDateTime(order.createdAt)}
            </span>
          </button>
        </td>
        <td className="px-4 py-3">
          <p className="font-medium text-ivory">{order.customerName}</p>
          <p className="text-[10px] text-lavender/60">
            Kirim {formatDate(order.deliveryDate)} &middot; oleh {order.createdBy}
          </p>
        </td>
        <td className="px-4 py-3 text-right font-semibold text-gold">
          {formatRupiah(order.totalAmount)}
        </td>
        <td className="px-4 py-3 text-xs text-lavender">
          {PAYMENT_METHOD_LABEL[order.paymentMethod] ?? order.paymentMethod}
        </td>
        <td className="px-4 py-3 text-center">
          <div className="flex justify-center">
            <OrderStatusBadge order={order} />
          </div>
        </td>
        <td className="px-4 py-3">
          <div className="flex items-center justify-end gap-1.5">
            {isAdmin && order.cancelStatus === "PENDING" && (
              <button
                type="button"
                onClick={onReviewCancel}
                className="inline-flex items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-500/10 px-2 py-1.5 text-[10px] font-bold text-sky-300 transition-colors duration-150 hover:border-sky-400/60 hover:bg-sky-500/20 hover:text-sky-200 active:scale-[0.97]"
              >
                <Clock className="h-3 w-3" />
                Tinjau
              </button>
            )}
            {isAdmin &&
              order.paymentStatus !== "LUNAS" &&
              order.cancelStatus !== "APPROVED" &&
              order.cancelStatus !== "PENDING" && (
                <button
                  type="button"
                  onClick={onMarkPaid}
                  disabled={updating}
                  className="inline-flex items-center gap-1 rounded-lg border border-gold/30 bg-[#17332A] px-2 py-1.5 text-[10px] font-bold text-champagne transition-colors duration-150 hover:border-[#2E8B57]/60 hover:bg-emerald-950/60 hover:text-ivory hover:shadow-[0_6px_16px_-8px_rgba(46,139,87,0.75)] active:scale-[0.97] disabled:opacity-60"
                >
                  {updating ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-3 w-3" />
                  )}
                  Lunas
                </button>
              )}
            <button
              type="button"
              onClick={onPrint}
              className="inline-flex items-center gap-1 rounded-lg border border-gold/20 bg-[#14181A] px-2 py-1.5 text-[10px] font-semibold text-lavender transition-colors duration-150 hover:border-[#2E8B57]/45 hover:bg-emerald-950/40 hover:text-champagne"
            >
              <Download className="h-3 w-3" />
              PDF
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={onDelete}
                disabled={deleting}
                title="Hapus transaksi (khusus Admin)"
                aria-label={`Hapus transaksi ${order.invoiceNumber}`}
                className="inline-flex items-center rounded-lg border border-red-400/25 bg-red-500/10 px-2 py-1.5 text-red-300 transition-colors duration-150 hover:border-red-400/50 hover:bg-red-500/20 hover:text-red-200 active:scale-[0.97] disabled:opacity-60"
              >
                {deleting ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Trash2 className="h-3 w-3" />
                )}
              </button>
            )}
          </div>
        </td>
      </tr>
      {!expanded && order.cancelStatus !== "NONE" && order.cancelReason && (
        <tr className="border-b border-white/5 bg-[#101A16]/80">
          <td colSpan={6} className="px-4 pb-3 pt-1.5">
            <div
              className={cn(
                "flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 rounded-lg border px-3 py-2 text-[11px] leading-relaxed",
                order.cancelStatus === "APPROVED"
                  ? "border-red-400/20 bg-red-500/10 text-red-200/90"
                  : order.cancelStatus === "PENDING"
                    ? "border-sky-400/25 bg-sky-500/10 text-sky-200/90"
                    : "border-amber-400/25 bg-amber-500/10 text-amber-200/90"
              )}
            >
              <span className="font-semibold">Alasan pembatalan:</span>
              <span className="min-w-0 flex-1">“{order.cancelReason}”</span>
              <span className="text-[9px] font-semibold uppercase tracking-wide opacity-75">
                {order.cancelStatus === "APPROVED"
                  ? "Dibatalkan"
                  : order.cancelStatus === "PENDING"
                    ? "Menunggu konfirmasi Admin"
                    : "Permintaan ditolak"}
              </span>
            </div>
          </td>
        </tr>
      )}
      {expanded && (
        <tr className="border-b border-white/5 bg-[#0E1712]/70">
          <td colSpan={6} className="px-4 py-3">
            <OrderDetail order={order} />
          </td>
        </tr>
      )}
    </>
  );
}

function OrderDetail({ order }: { order: Order }) {
  return (
    <div className="grid gap-3 lg:grid-cols-[1fr_260px]">
      <div className="overflow-x-auto rounded-xl border border-[#2E8B57]/20 bg-[#111B16]/85">
        <table className="w-full text-left text-[11px]">
          <thead>
            <tr className="border-b border-[#2E8B57]/15 bg-[#0E1712] text-[9px] font-bold uppercase tracking-wider text-gold">
              <th className="px-3 py-2">Barang</th>
              <th className="px-3 py-2 text-right">Qty</th>
              <th className="px-3 py-2 text-right">Harga</th>
              <th className="px-3 py-2 text-right">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.id} className="border-b border-white/5 last:border-0">
                <td className="px-3 py-2 text-ivory">{item.productName}</td>
                <td className="whitespace-nowrap px-3 py-2 text-right text-lavender">
                  {formatQty(item.quantity)} {item.unit}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-right text-lavender">
                  {formatRupiah(item.price)}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-right font-semibold text-gold">
                  {formatRupiah(item.subtotal)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="space-y-2">
        {order.cancelStatus !== "NONE" && (
          <div
            className={cn(
              "rounded-xl border px-3 py-2.5 text-[10px] leading-relaxed",
              order.cancelStatus === "APPROVED"
                ? "border-red-400/25 bg-red-500/10 text-red-200/90"
                : order.cancelStatus === "PENDING"
                  ? "border-sky-400/25 bg-sky-500/10 text-sky-200/90"
                  : "border-amber-400/25 bg-amber-500/10 text-amber-200/90"
            )}
          >
            <p className="font-semibold">
              {order.cancelStatus === "APPROVED"
                ? "Pesanan dibatalkan"
                : order.cancelStatus === "PENDING"
                  ? "Permintaan pembatalan"
                  : "Permintaan pembatalan ditolak"}
            </p>
            {order.cancelReason && <p className="mt-1">“{order.cancelReason}”</p>}
            {order.cancelRequestedAt && (
              <p className="mt-1 text-[9px] opacity-80">
                Diajukan {formatDateTime(order.cancelRequestedAt)}
              </p>
            )}
            {(order.cancelStatus === "APPROVED" || order.cancelStatus === "REJECTED") &&
              order.cancelReviewedAt && (
                <p className="text-[9px] opacity-80">
                  {order.cancelStatus === "APPROVED" ? "Dikonfirmasi" : "Ditolak"}{" "}
                  {formatDateTime(order.cancelReviewedAt)}
                  {order.cancelReviewedBy ? ` oleh ${order.cancelReviewedBy}` : ""}
                </p>
              )}
          </div>
        )}
        <div className="space-y-1.5 rounded-xl border border-[#2E8B57]/20 bg-[#111B16]/85 p-3 text-[11px]">
        <div className="flex justify-between text-lavender">
          <span>Diskon</span>
          <span>{formatRupiah(order.discount)}</span>
        </div>
        <div className="flex justify-between text-lavender">
          <span>Ongkir</span>
          <span>{formatRupiah(order.shippingCost)}</span>
        </div>
        <div className="flex justify-between border-t border-gold/20 pt-1.5 font-bold text-gold">
          <span>Grand Total</span>
          <span>{formatRupiah(order.totalAmount)}</span>
        </div>
        {order.customerAddress && (
          <p className="border-t border-white/5 pt-1.5 text-[10px] leading-relaxed text-lavender">
            <span className="font-semibold text-lavender">Alamat:</span> {order.customerAddress}
          </p>
        )}
        <p className="flex items-center gap-1 pt-0.5 text-[10px] text-lavender/60">
          <Wallet className="h-3 w-3" />
          {PAYMENT_METHOD_LABEL[order.paymentMethod] ?? order.paymentMethod}
          <CalendarDays className="ml-1.5 h-3 w-3" />
          Kirim {formatDate(order.deliveryDate)}
        </p>
        </div>
      </div>
    </div>
  );
}
