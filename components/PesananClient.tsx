"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  FileText,
  FilterX,
  Loader2,
  MessageCircle,
  Plus,
  Search,
  ShoppingBag,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import { buildWhatsAppUrl, createInvoicePdfDocument, InvoiceOrder } from "@/lib/invoice-pdf";
import {
  cn,
  formatDate,
  formatDateTime,
  formatQty,
  formatRupiah,
  toDateInputValue,
} from "@/lib/utils";
import { PAYMENT_METHOD_LABEL } from "@/lib/constants";
import { useDocumentPreview } from "./DocumentPreview";
import OrderStatusBadge from "./OrderStatusBadge";
import ThemeToggle from "./ThemeToggle";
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

function canRequestCancel(order: Order) {
  return order.cancelStatus === "NONE" || order.cancelStatus === "REJECTED";
}

export default function PesananClient({ customerName }: { customerName: string }) {
  const { toast } = useToast();
  const { previewPdf } = useDocumentPreview();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [status, setStatus] = useState("ALL");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [requestingCancel, setRequestingCancel] = useState(false);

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
      if (!response.ok) throw new Error(data.error || "Gagal memuat pesanan.");
      setOrders(data.orders);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat pesanan.");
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
    const unpaid = active.filter((order) => order.paymentStatus !== "LUNAS");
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

  async function openNotaPreview(order: Order) {
    setBusyId(order.id);
    try {
      const document = await createInvoicePdfDocument(order);
      previewPdf({
        title: `Nota ${order.invoiceNumber}`,
        fileName: document.fileName,
        blob: document.blob,
      });
    } catch {
      toast("Gagal membuat pratinjau nota.", "error");
    } finally {
      setBusyId(null);
    }
  }

  function openCancelModal(order: Order) {
    if (!canRequestCancel(order)) return;
    setCancelTarget(order);
    setCancelReason("");
    setCancelError(null);
  }

  async function submitCancelRequest(event: React.FormEvent) {
    event.preventDefault();
    if (!cancelTarget) return;
    const reason = cancelReason.trim();
    if (reason.length < 5) {
      setCancelError("Alasan pembatalan minimal 5 karakter.");
      return;
    }

    setRequestingCancel(true);
    setCancelError(null);
    try {
      const response = await fetch(`/api/orders/${cancelTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "request-cancel", reason }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Gagal mengirim permintaan pembatalan.");
      }
      setOrders((current) =>
        current.map((item) => (item.id === data.order.id ? { ...item, ...data.order } : item))
      );
      toast(
        `Permintaan pembatalan ${cancelTarget.invoiceNumber} terkirim. Menunggu konfirmasi Admin.`
      );
      setCancelTarget(null);
      setCancelReason("");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal mengirim permintaan pembatalan.";
      setCancelError(message);
      toast(message, "error");
    } finally {
      setRequestingCancel(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-gold">
            <ShoppingBag className="h-3.5 w-3.5" />
            Akun Pelanggan
          </div>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-ivory sm:text-3xl">
            Pesanan Saya
          </h1>
          <p className="mt-1 text-sm text-lavender">
            Halo {customerName}, cari pesanan lama, pantau status, dan pratinjau nota PDF Anda di sini.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <ThemeToggle className="hidden lg:inline-flex" />
          <Link href="/order" className="btn-primary">
            <Plus className="h-4 w-4" />
            Buat Pesanan
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
        <div className="card card-lift anim-rise px-3 py-3 sm:px-4">
          <p className="text-lg font-bold tabular-nums text-ivory sm:text-xl">{summary.count}</p>
          <p className="text-[10px] font-medium text-lavender sm:text-[11px]">Pesanan tampil</p>
        </div>
        <div className="card card-lift anim-rise px-3 py-3 sm:px-4" style={{ animationDelay: "50ms" }}>
          <p className="truncate text-lg font-bold tabular-nums text-gold sm:text-xl">
            {formatRupiah(summary.total)}
          </p>
          <p className="text-[10px] font-medium text-lavender sm:text-[11px]">Nilai belanja</p>
        </div>
        <div className="card card-lift anim-rise col-span-2 px-3 py-3 sm:col-span-1 sm:px-4" style={{ animationDelay: "100ms" }}>
          <p className="truncate text-lg font-bold tabular-nums text-amber-400 sm:text-xl">
            {formatRupiah(summary.unpaidAmount)}
          </p>
          <p className="text-[10px] font-medium text-lavender sm:text-[11px]">
            Belum lunas ({summary.unpaidCount})
          </p>
        </div>
      </div>

      <div className="card anim-rise p-3 sm:p-4" style={{ animationDelay: "90ms" }}>
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-end">
          <div className="flex-1">
            <label className="label" htmlFor="search-pesanan">
              Cari
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-lavender/60" />
              <input
                id="search-pesanan"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Nomor invoice..."
                className="input pl-10"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5 lg:w-72">
            <div>
              <label className="label" htmlFor="from-pesanan">Dari</label>
              <input
                id="from-pesanan"
                type="date"
                value={from}
                onChange={(event) => setFrom(event.target.value)}
                className="input text-xs"
              />
            </div>
            <div>
              <label className="label" htmlFor="to-pesanan">Sampai</label>
              <input
                id="to-pesanan"
                type="date"
                value={to}
                onChange={(event) => setTo(event.target.value)}
                className="input text-xs"
              />
            </div>
          </div>
          <div className="lg:w-44">
            <label className="label" htmlFor="status-pesanan">Status</label>
            <select
              id="status-pesanan"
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
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="flex animate-pulse items-center gap-3 rounded-xl p-3">
              <div className="h-9 w-9 rounded-lg bg-aubergine" />
              <div className="flex-1 space-y-1.5">
                <div className="h-3 w-1/4 rounded bg-aubergine" />
                <div className="h-2.5 w-1/3 rounded bg-aubergine" />
              </div>
              <div className="h-3 w-20 rounded bg-aubergine" />
            </div>
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="card flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-gold/20 bg-aubergine text-gold/60">
            <FileText className="h-6 w-6" />
          </div>
          <p className="mt-4 text-sm font-semibold text-ivory">
            {hasFilter ? "Tidak ada pesanan yang cocok" : "Belum ada pesanan"}
          </p>
          <p className="mt-1 max-w-xs text-xs text-lavender">
            {hasFilter
              ? "Tidak ada pesanan pada rentang tanggal atau status tersebut. Coba ubah filter."
              : "Mulai pesan sayur, buah, dan bahan kering segar dari katalog RUCOLA."}
          </p>
          {hasFilter ? (
            <button type="button" onClick={resetFilters} className="btn-secondary mt-4">
              Reset filter
            </button>
          ) : (
            <Link href="/order" className="btn-primary mt-4">
              <Plus className="h-4 w-4" />
              Buat Pesanan Pertama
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
                  <tr className="border-b border-accent/15 bg-table-head text-[10px] font-bold uppercase tracking-wider text-gold">
                    <th className="px-4 py-3">Invoice / Tanggal</th>
                    <th className="px-4 py-3">Kirim</th>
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
                        busy={busyId === order.id}
                        onToggle={() => setExpandedId(expanded ? null : order.id)}
                        onPrint={() => void openNotaPreview(order)}
                        onRequestCancel={() => openCancelModal(order)}
                      />
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="border-t border-accent/15 bg-table-head/70 px-4 py-2.5 text-[11px] text-lavender">
              Menampilkan <strong className="text-ivory">{orders.length}</strong> pesanan
              {hasFilter && " sesuai filter"}
            </div>
          </div>

          {/* Mobile */}
          <div className="grid gap-2.5 sm:grid-cols-2 lg:hidden">
            {orders.map((order, index) => {
              const expanded = expandedId === order.id;
              return (
                <article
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

                    <div className="mt-2.5 flex items-end justify-between gap-2">
                      <div>
                        <p className="text-base font-bold tabular-nums text-gold">
                          {formatRupiah(order.totalAmount)}
                        </p>
                        <p className="text-[10px] text-lavender/60">
                          {PAYMENT_METHOD_LABEL[order.paymentMethod] ?? order.paymentMethod} &middot;{" "}
                          {order.items.length} item &middot; kirim {formatDate(order.deliveryDate)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setExpandedId(expanded ? null : order.id)}
                        className="btn-ghost"
                      >
                        {expanded ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                        Detail
                      </button>
                    </div>
                  </div>

                  {expanded && (
                    <div className="border-t border-white/5 bg-panel-muted/60 px-3.5 py-3">
                      <OrderDetail order={order} />
                    </div>
                  )}

                  <div className="flex gap-2 border-t border-white/5 p-2.5">
                    <button
                      type="button"
                      onClick={() => void openNotaPreview(order)}
                      disabled={busyId === order.id}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-gold/20 bg-midnight px-2 py-2 text-[11px] font-semibold text-lavender transition-colors duration-150 hover:border-accent/45 hover:bg-emerald-950/40 hover:text-champagne disabled:opacity-60"
                    >
                      {busyId === order.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <FileText className="h-3.5 w-3.5" />
                      )}
                      Lihat Nota
                    </button>
                    <a
                      href={buildWhatsAppUrl(order)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#25D366]/30 bg-[#25D366]/10 px-2 py-2 text-[11px] font-semibold text-success-bright transition-colors duration-150 hover:border-[#25D366]/60 hover:bg-[#25D366]/20 hover:text-success-brighter"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Kirim ke RUCOLA
                    </a>
                    {canRequestCancel(order) && (
                      <button
                        type="button"
                        onClick={() => openCancelModal(order)}
                        title="Ajukan pembatalan pesanan"
                        aria-label={`Ajukan pembatalan ${order.invoiceNumber}`}
                        className="flex shrink-0 items-center justify-center rounded-lg border border-red-400/25 bg-red-500/10 px-3 py-2 text-red-400 transition-colors duration-150 hover:border-red-400/50 hover:bg-red-500/20 hover:text-red-500 active:scale-[0.97]"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {cancelTarget && (
        <div className="anim-fade fixed inset-0 z-[75] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <form
            onSubmit={submitCancelRequest}
            className="anim-pop w-full rounded-t-2xl border border-red-400/20 bg-midnight p-5 shadow-card sm:max-w-md sm:rounded-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-500/15 text-red-400">
                <XCircle className="h-5 w-5" />
              </div>
              <button
                type="button"
                onClick={() => {
                  setCancelTarget(null);
                  setCancelError(null);
                }}
                className="rounded-lg p-2 text-lavender/60 hover:bg-aubergine hover:text-champagne"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <h3 className="mt-3 text-base font-bold tracking-tight text-ivory">
              Ajukan Pembatalan Pesanan
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-lavender">
              Nota <strong className="text-ivory">{cancelTarget.invoiceNumber}</strong> —{" "}
              <span className="tabular-nums">{formatRupiah(cancelTarget.totalAmount)}</span>.
              Permintaan ini akan dikonfirmasi Admin terlebih dahulu.
            </p>
            <label htmlFor="cancel-reason" className="label mt-4">
              Alasan pembatalan
            </label>
            <textarea
              id="cancel-reason"
              value={cancelReason}
              onChange={(event) => setCancelReason(event.target.value)}
              rows={4}
              maxLength={300}
              required
              minLength={5}
              placeholder="Contoh: Pesanan tertunda, bahan sudah tidak dibutuhkan."
              className="input resize-none"
              autoFocus
            />
            <div className="mt-1 flex items-center justify-between text-[10px] text-lavender/60">
              <span>Minimal 5 karakter.</span>
              <span className="tabular-nums">{cancelReason.length}/300</span>
            </div>
            {cancelError && <p className="mt-2 text-xs text-red-400">{cancelError}</p>}
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setCancelTarget(null);
                  setCancelError(null);
                }}
                disabled={requestingCancel}
                className="btn-secondary flex-1"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={requestingCancel || cancelReason.trim().length < 5}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
              >
                {requestingCancel ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <XCircle className="h-4 w-4" />
                )}
                Kirim Permintaan
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function OrderRows({
  order,
  expanded,
  busy,
  onToggle,
  onPrint,
  onRequestCancel,
}: {
  order: Order;
  expanded: boolean;
  busy: boolean;
  onToggle: () => void;
  onPrint: () => void;
  onRequestCancel: () => void;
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
          <p className="font-medium text-ivory">{formatDate(order.deliveryDate)}</p>
          <p className="text-[10px] text-lavender/60">{order.items.length} item</p>
        </td>
        <td className="px-4 py-3 text-right font-semibold tabular-nums text-gold">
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
            <button
              type="button"
              onClick={onPrint}
              disabled={busy}
              className="inline-flex items-center gap-1 rounded-lg border border-gold/20 bg-midnight px-2 py-1.5 text-[10px] font-semibold text-lavender transition-colors duration-150 hover:border-accent/45 hover:bg-emerald-950/40 hover:text-champagne disabled:opacity-60"
            >
              {busy ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <FileText className="h-3 w-3" />
              )}
              Nota
            </button>
            <a
              href={buildWhatsAppUrl(order)}
              target="_blank"
              rel="noopener noreferrer"
              title="Kirim pesanan ke WhatsApp RUCOLA"
              aria-label={`Kirim pesanan ${order.invoiceNumber} ke WhatsApp RUCOLA`}
              className="inline-flex items-center rounded-lg border border-[#25D366]/30 bg-[#25D366]/10 px-2 py-1.5 text-success-bright transition-colors duration-150 hover:border-[#25D366]/60 hover:bg-[#25D366]/20 hover:text-success-brighter"
            >
              <MessageCircle className="h-3 w-3" />
            </a>
            {canRequestCancel(order) && (
              <button
                type="button"
                onClick={onRequestCancel}
                title="Ajukan pembatalan pesanan"
                aria-label={`Ajukan pembatalan ${order.invoiceNumber}`}
                className="inline-flex items-center gap-1 rounded-lg border border-red-400/25 bg-red-500/10 px-2 py-1.5 text-[10px] font-semibold text-red-400 transition-colors duration-150 hover:border-red-400/50 hover:bg-red-500/20 hover:text-red-500 active:scale-[0.97]"
              >
                <XCircle className="h-3 w-3" />
                Batal
              </button>
            )}
          </div>
        </td>
      </tr>
      {expanded && (
        <tr className="border-b border-white/5 bg-table-head/70">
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
      <div className="overflow-x-auto rounded-xl border border-accent/20 bg-surface-card/85">
        <table className="w-full text-left text-[11px]">
          <thead>
            <tr className="border-b border-accent/15 bg-table-head text-[9px] font-bold uppercase tracking-wider text-gold">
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
                <td className="px-3 py-2 text-right whitespace-nowrap text-lavender">
                  {formatQty(item.quantity)} {item.unit}
                </td>
                <td className="px-3 py-2 text-right whitespace-nowrap text-lavender">
                  {formatRupiah(item.price)}
                </td>
                <td className="px-3 py-2 text-right whitespace-nowrap font-semibold text-gold">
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
                ? "border-red-400/25 bg-red-500/10 text-red-400/90"
                : order.cancelStatus === "PENDING"
                  ? "border-sky-400/25 bg-sky-500/10 text-sky-600/90"
                  : "border-amber-400/25 bg-amber-500/10 text-amber-400/90"
            )}
          >
            <p className="font-semibold">
              {order.cancelStatus === "APPROVED"
                ? "Pesanan dibatalkan"
                : order.cancelStatus === "PENDING"
                  ? "Menunggu konfirmasi pembatalan"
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
        <div className="space-y-1 rounded-xl border border-accent/20 bg-surface-card/85 px-3 py-2.5 text-[11px]">
          <div className="flex justify-between text-lavender">
            <span>Diskon</span>
            <span className="tabular-nums">{formatRupiah(order.discount)}</span>
          </div>
          <div className="flex justify-between text-lavender">
            <span>Ongkir</span>
            <span className="tabular-nums">{formatRupiah(order.shippingCost)}</span>
          </div>
          <div className="flex justify-between border-t border-white/5 pt-1 font-bold text-gold">
            <span>Grand Total</span>
            <span className="tabular-nums">{formatRupiah(order.totalAmount)}</span>
          </div>
        </div>
        {(order.shippingRegency || order.customerAddress) && (
          <div className="space-y-1 rounded-xl border border-accent/20 bg-surface-card/85 px-3 py-2.5 text-[10px] leading-relaxed text-lavender">
            {order.shippingRegency && (
              <p>
                <span className="font-semibold text-ivory">Kabupaten/Kota tujuan:</span>{" "}
                {order.shippingRegency}
              </p>
            )}
            {order.customerAddress && (
              <p>
                <span className="font-semibold text-ivory">Alamat kirim:</span>{" "}
                {order.customerAddress}
              </p>
            )}
          </div>
        )}
        <p className="flex flex-wrap items-center gap-1 px-1 text-[10px] text-lavender/60">
          <Wallet className="h-3 w-3" />
          {PAYMENT_METHOD_LABEL[order.paymentMethod] ?? order.paymentMethod}
          <CalendarDays className="ml-1.5 h-3 w-3" />
          Kirim {formatDate(order.deliveryDate)}
        </p>
      </div>
    </div>
  );
}