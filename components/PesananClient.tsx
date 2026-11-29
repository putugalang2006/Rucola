"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  Loader2,
  MessageCircle,
  Plus,
  Search,
  ShoppingBag,
  Wallet,
} from "lucide-react";
import { buildWhatsAppUrl, downloadInvoicePdf, InvoiceOrder } from "@/lib/invoice-pdf";
import {
  cn,
  formatDate,
  formatDateTime,
  formatQty,
  formatRupiah,
} from "@/lib/utils";
import { PAYMENT_METHOD_LABEL } from "@/lib/constants";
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
};

export default function PesananClient({ customerName }: { customerName: string }) {
  const { toast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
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
  }, [search, status]);

  useEffect(() => {
    const timer = window.setTimeout(loadOrders, 300);
    return () => window.clearTimeout(timer);
  }, [loadOrders]);

  const summary = useMemo(() => {
    const total = orders.reduce((sum, order) => sum + order.totalAmount, 0);
    const unpaid = orders.filter((order) => order.paymentStatus !== "LUNAS");
    return {
      count: orders.length,
      total,
      unpaidCount: unpaid.length,
      unpaidAmount: unpaid.reduce((sum, order) => sum + order.totalAmount, 0),
    };
  }, [orders]);

  async function printPdf(order: Order) {
    setBusyId(order.id);
    try {
      await downloadInvoicePdf(order);
      toast(`Nota ${order.invoiceNumber} diunduh.`);
    } catch {
      toast("Gagal membuat PDF nota.", "error");
    } finally {
      setBusyId(null);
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
            Halo {customerName}, pantau status pesanan dan unduh nota PDF Anda di sini.
          </p>
        </div>
        <Link href="/order" className="btn-primary self-start sm:self-auto">
          <Plus className="h-4 w-4" />
          Buat Pesanan
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
        <div className="card card-lift anim-rise px-3 py-3 sm:px-4">
          <p className="text-lg font-bold tabular-nums text-ivory sm:text-xl">{summary.count}</p>
          <p className="text-[10px] font-medium text-lavender sm:text-[11px]">Total pesanan</p>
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
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="label" htmlFor="search-pesanan">
              Cari pesanan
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
          <div className="sm:w-52">
            <label className="label" htmlFor="status-pesanan">
              Status
            </label>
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
        <div className="grid gap-2.5 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="card animate-pulse space-y-2 p-4">
              <div className="h-3 w-1/3 rounded bg-[#1C2224]" />
              <div className="h-2.5 w-1/2 rounded bg-[#1C2224]" />
              <div className="h-5 w-1/4 rounded bg-[#1C2224]" />
            </div>
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="card flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-gold/20 bg-[#1C2224] text-gold/60">
            <FileText className="h-6 w-6" />
          </div>
          <p className="mt-4 text-sm font-semibold text-ivory">
            {search || status !== "ALL" ? "Tidak ada pesanan yang cocok" : "Belum ada pesanan"}
          </p>
          <p className="mt-1 max-w-xs text-xs text-lavender">
            {search || status !== "ALL"
              ? "Coba ubah kata kunci atau filter status."
              : "Mulai pesan sayur, buah, dan bahan kering segar dari katalog RUCOLA."}
          </p>
          <Link href="/order" className="btn-primary mt-4">
            <Plus className="h-4 w-4" />
            Buat Pesanan Pertama
          </Link>
        </div>
      ) : (
        <div className="grid gap-2.5 sm:grid-cols-2">
          {orders.map((order, index) => {
            const expanded = expandedId === order.id;
            const paid = order.paymentStatus === "LUNAS";
            return (
              <article
                key={order.id}
                style={{ animationDelay: `${Math.min(index, 10) * 35}ms` }}
                className="card card-lift anim-rise overflow-hidden hover:bg-emerald-950/25"
              >
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-bold uppercase tracking-wide text-gold">
                        {order.invoiceNumber}
                      </p>
                      <p className="mt-0.5 text-[10px] text-lavender/60">
                        {formatDateTime(order.createdAt)}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "badge shrink-0",
                        paid
                          ? "border border-gold/30 bg-[#17332A] text-champagne"
                          : "border border-amber-400/40 bg-amber-100 text-amber-400"
                      )}
                    >
                      {paid ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <AlertCircle className="h-3 w-3" />
                      )}
                      {paid ? "Lunas" : "Belum Lunas"}
                    </span>
                  </div>

                  <div className="mt-3 flex items-end justify-between gap-2">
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
                  <div className="border-t border-white/5 bg-[#16201C]/60 px-4 py-3">
                    <ul className="space-y-1.5">
                      {order.items.map((item) => (
                        <li key={item.id} className="flex items-baseline justify-between gap-3 text-[11px]">
                          <span className="min-w-0 flex-1 truncate text-ivory">{item.productName}</span>
                          <span className="whitespace-nowrap text-lavender">
                            {formatQty(item.quantity)} {item.unit}
                          </span>
                          <span className="w-24 whitespace-nowrap text-right font-semibold text-gold">
                            {formatRupiah(item.subtotal)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-2.5 space-y-1 border-t border-white/5 pt-2 text-[11px]">
                      <div className="flex justify-between text-lavender">
                        <span>Diskon</span>
                        <span>{formatRupiah(order.discount)}</span>
                      </div>
                      <div className="flex justify-between text-lavender">
                        <span>Ongkir</span>
                        <span>{formatRupiah(order.shippingCost)}</span>
                      </div>
                      <div className="flex justify-between font-bold text-gold">
                        <span>Grand Total</span>
                        <span>{formatRupiah(order.totalAmount)}</span>
                      </div>
                    </div>
                    {order.customerAddress && (
                      <p className="mt-2 border-t border-white/5 pt-2 text-[10px] leading-relaxed text-lavender">
                        <span className="font-semibold">Alamat:</span> {order.customerAddress}
                      </p>
                    )}
                    <p className="mt-1 flex items-center gap-1 text-[10px] text-lavender/60">
                      <Wallet className="h-3 w-3" />
                      {PAYMENT_METHOD_LABEL[order.paymentMethod] ?? order.paymentMethod}
                      <CalendarDays className="ml-1.5 h-3 w-3" />
                      Kirim {formatDate(order.deliveryDate)}
                    </p>
                  </div>
                )}

                <div className="flex gap-2 border-t border-white/5 p-2.5">
                  <button
                    type="button"
                    onClick={() => void printPdf(order)}
                    disabled={busyId === order.id}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-gold/20 bg-[#14181A] px-2 py-2 text-[11px] font-semibold text-lavender transition-colors duration-150 hover:border-[#2E8B57]/45 hover:bg-emerald-950/40 hover:text-champagne disabled:opacity-60"
                  >
                    {busyId === order.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Download className="h-3.5 w-3.5" />
                    )}
                    Cetak Nota
                  </button>
                  <a
                    href={buildWhatsAppUrl(order)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#25D366]/30 bg-[#25D366]/10 px-2 py-2 text-[11px] font-semibold text-[#7FE0A3] transition-colors duration-150 hover:border-[#25D366]/60 hover:bg-[#25D366]/20 hover:text-[#B6F0C9]"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Kirim ke RUCOLA
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
