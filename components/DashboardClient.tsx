"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  Download,
  FileDown,
  FileSpreadsheet,
  Loader2,
  ReceiptText,
  ShoppingCart,
  TrendingUp,
  Trophy,
  Wallet,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { createSalesReportDocument } from "@/lib/sales-report-pdf";
import { cn, formatDateTime, formatNumber, formatRupiah, toDateInputValue } from "@/lib/utils";
import { useDocumentPreview } from "./DocumentPreview";
import { useToast } from "./Toast";

type SeriesPoint = { date: string; label: string; revenue: number; orders: number };
type TopProduct = { productName: string; revenue: number; quantity: number };
type PriceLog = {
  id: string;
  productName: string;
  unit: string;
  oldPrice: number;
  newPrice: number;
  changedBy: string;
  changedAt: string;
};

type DashboardData = {
  kpi: {
    todayRevenue: number;
    todayTransactions: number;
    monthRevenue: number;
    monthTransactions: number;
    totalTransactions: number;
    outstandingReceivables: number;
    outstandingCount: number;
  };
  series7: SeriesPoint[];
  series30: SeriesPoint[];
  monthSeries: SeriesPoint[];
  monthPeriod: { start: string; end: string; label: string };
  topProducts: TopProduct[];
  priceLogs: PriceLog[];
};

export default function DashboardClient() {
  const { toast } = useToast();
  const { previewPdf } = useDocumentPreview();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [range, setRange] = useState<7 | 30>(7);
  const [reporting, setReporting] = useState(false);

  const now = useMemo(() => new Date(), []);
  const [exportFrom, setExportFrom] = useState(
    toDateInputValue(new Date(now.getFullYear(), now.getMonth(), 1))
  );
  const [exportTo, setExportTo] = useState(toDateInputValue(now));

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/dashboard", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Gagal memuat dashboard.");
      setData(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const series = data ? (range === 7 ? data.series7 : data.series30) : [];
  const maxRevenue = Math.max(...series.map((point) => point.revenue), 1);
  const topRevenue = Math.max(...(data?.topProducts.map((item) => item.revenue) ?? [0]), 1);

  async function handleDownloadReport() {
    if (!data || reporting) return;

    setReporting(true);
    try {
      const document = await createSalesReportDocument({
        series: data.monthSeries,
        period: data.monthPeriod,
      });
      previewPdf({
        title: "Rekap Penjualan 30 Hari",
        fileName: document.fileName,
        blob: document.blob,
      });
      toast("Pratinjau rekap penjualan bulan ini siap. Periksa lalu unduh PDF.", "info");
    } catch (error) {
      console.error("Gagal membuat rekap penjualan PDF:", error);
      toast("Gagal membuat rekap PDF. Silakan coba lagi.", "error");
    } finally {
      setReporting(false);
    }
  }

  function handleExport(format: "xlsx" | "csv") {
    if (exportFrom && exportTo && exportFrom > exportTo) {
      toast("Tanggal awal tidak boleh melebihi tanggal akhir.", "error");
      return;
    }
    const params = new URLSearchParams();
    if (exportFrom) params.set("from", exportFrom);
    if (exportTo) params.set("to", exportTo);
    params.set("format", format);
    window.location.href = `/api/export?${params.toString()}`;
    toast(
      format === "xlsx"
        ? "File Excel laporan sedang diunduh."
        : "File CSV laporan sedang diunduh.",
      "info",
    );
  }

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="space-y-2">
          <div className="h-3 w-24 animate-pulse rounded bg-[#182020]" />
          <div className="h-8 w-64 animate-pulse rounded bg-[#182020]" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="card h-28 animate-pulse p-5">
              <div className="h-3 w-24 rounded bg-[#1C2224]" />
              <div className="mt-4 h-7 w-32 rounded bg-[#1C2224]" />
              <div className="mt-2 h-2.5 w-20 rounded bg-[#1C2224]" />
            </div>
          ))}
        </div>
        <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
          <div className="card h-80 animate-pulse" />
          <div className="card h-80 animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="card flex flex-col items-center px-6 py-20 text-center">
        <AlertCircle className="h-10 w-10 text-red-400" />
        <p className="mt-3 text-sm font-semibold text-ivory">Dashboard gagal dimuat</p>
        <p className="mt-1 text-xs text-lavender">{error}</p>
        <button type="button" onClick={loadDashboard} className="btn-primary mt-4">
          Coba lagi
        </button>
      </div>
    );
  }

  const kpiCards = [
    {
      label: "Omzet Hari Ini",
      value: formatRupiah(data.kpi.todayRevenue),
      caption: `${data.kpi.todayTransactions} transaksi hari ini`,
      icon: Wallet,
      tone: "bg-[#14402F] text-gold ring-1 ring-gold/40",
      accent: "text-gold",
    },
    {
      label: "Omzet Bulan Ini",
      value: formatRupiah(data.kpi.monthRevenue),
      caption: `${data.kpi.monthTransactions} transaksi bulan berjalan`,
      icon: TrendingUp,
      tone: "bg-emerald-50 text-emerald-400 ring-1 ring-emerald-400/30",
      accent: "text-gold",
    },
    {
      label: "Total Transaksi",
      value: formatNumber(data.kpi.totalTransactions, 0),
      caption: "Sejak aplikasi digunakan",
      icon: ReceiptText,
      tone: "bg-sky-50 text-sky-400 ring-1 ring-sky-400/30",
      accent: "text-ivory",
    },
    {
      label: "Total Piutang",
      value: formatRupiah(data.kpi.outstandingReceivables),
      caption: `${data.kpi.outstandingCount} transaksi belum lunas`,
      icon: AlertCircle,
      tone: "bg-amber-50 text-amber-400 ring-1 ring-amber-400/30",
      accent: "text-amber-400",
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-gold">
            <TrendingUp className="h-3.5 w-3.5" />
            Financial Overview
          </div>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-ivory sm:text-3xl">
            Dashboard Keuangan
          </h1>
          <p className="mt-1 text-sm text-lavender">
            Ringkasan performa penjualan RUCOLA FOOD SUPLIER secara otomatis.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/order" className="btn-secondary">
            <ShoppingCart className="h-4 w-4" />
            Order Baru
          </Link>
          <Link href="/transaksi" className="btn-primary">
            <ReceiptText className="h-4 w-4" />
            Lihat Transaksi
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* KPI */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card, index) => (
          <div
            key={card.label}
            style={{ animationDelay: `${index * 60}ms` }}
            className="card card-lift anim-rise group relative overflow-hidden border-t-2 border-t-[#4E9B78] p-4 sm:p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-lavender">
                {card.label}
              </p>
              <span
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-xl transition group-hover:scale-105",
                  card.tone
                )}
              >
                <card.icon className="h-4 w-4" />
              </span>
            </div>
            <p className={cn("mt-3 truncate text-xl font-bold tabular-nums tracking-tight sm:text-[22px]", card.accent)}>
              {card.value}
            </p>
            <p className="mt-1 text-[10px] font-medium text-lavender/60">{card.caption}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        {/* Grafik tren */}
        <section className="card anim-rise p-4 sm:p-5" style={{ animationDelay: "180ms" }}>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-sm font-bold tracking-tight text-ivory">Tren Penjualan</h2>
              <p className="mt-0.5 text-[11px] text-lavender">
                Total omzet per hari &middot; {range} hari terakhir
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="flex gap-1 rounded-lg border border-gold/20 bg-[#0E1213] p-0.5">
                {([7, 30] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setRange(option)}
                    className={cn(
                      "rounded-md px-3 py-1.5 text-[10px] font-bold transition",
                      range === option
                        ? "bg-gradient-to-r from-[#14402F] to-[#1E5B45] text-gold ring-1 ring-gold/40"
                        : "text-lavender hover:text-champagne"
                    )}
                  >
                    {option} HARI
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => void handleDownloadReport()}
                disabled={reporting || !data}
                title="Pratinjau rekap penjualan 30 hari bulan ini (PDF)"
                aria-label="Pratinjau rekap penjualan 30 hari bulan ini dalam PDF"
                className="inline-flex items-center gap-1.5 rounded-lg border border-gold/25 bg-[#14181A] px-2.5 py-1.5 text-[10px] font-bold text-gold transition hover:border-gold/55 hover:bg-[#1C2224] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {reporting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FileDown className="h-3.5 w-3.5" />
                )}
                PDF
              </button>
            </div>
          </div>

          <div className="mt-4 h-[250px] w-full">
            {series.every((point) => point.revenue === 0) ? (
              <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-gold/20 bg-[#0E1213]/60 text-center">
                <TrendingUp className="h-8 w-8 text-gold/30" />
                <p className="mt-2 text-xs font-semibold text-lavender">
                  Belum ada penjualan pada periode ini
                </p>
                <p className="mt-0.5 text-[10px] text-lavender/60">
                  Buat transaksi baru untuk melihat grafik otomatis.
                </p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={series} margin={{ top: 8, right: 4, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#4E9B78" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#1E5B45" stopOpacity={0.04} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#33224F" strokeOpacity={0.5} vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 9, fill: "#9FA8A2" }}
                    axisLine={false}
                    tickLine={false}
                    interval={range === 30 ? 4 : 0}
                    dy={4}
                  />
                  <YAxis
                    tick={{ fontSize: 9, fill: "#9FA8A2" }}
                    axisLine={false}
                    tickLine={false}
                    domain={[0, Math.ceil(maxRevenue / 100000) * 100000 || 100000]}
                    tickFormatter={(value: number) =>
                      value >= 1000000
                        ? `${(value / 1000000).toFixed(1)} jt`
                        : value >= 1000
                          ? `${Math.round(value / 1000)} rb`
                          : String(value)
                    }
                    width={52}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#4E9B78"
                    strokeWidth={2.2}
                    fill="url(#revenueGradient)"
                    activeDot={{ r: 4, strokeWidth: 2, stroke: "#14181A", fill: "#4E9B78" }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        {/* Top produk */}
        <section className="card anim-rise flex flex-col overflow-hidden" style={{ animationDelay: "240ms" }}>
          <div className="flex items-center justify-between border-b border-gold/15 px-4 py-3.5 sm:px-5">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-400 ring-1 ring-gold/30">
                <Trophy className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold tracking-tight text-ivory">Top 10 Produk Terlaris</h2>
                <p className="text-[10px] text-lavender">Berdasarkan pendapatan</p>
              </div>
            </div>
            <Link href="/katalog" className="text-[10px] font-bold text-gold hover:underline">
              Katalog
            </Link>
          </div>

          {data.topProducts.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center px-5 py-12 text-center">
              <Trophy className="h-8 w-8 text-gold/25" />
              <p className="mt-2 text-xs font-semibold text-lavender">Belum ada data produk terjual</p>
            </div>
          ) : (
            <div className="flex-1 divide-y divide-white/5">
              {data.topProducts.map((product, index) => (
                <div key={product.productName} className="px-4 py-2.5 sm:px-5">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10px] font-bold",
                        index === 0
                          ? "bg-amber-100 text-amber-700"
                          : index === 1
                            ? "border border-gold/15 bg-[#182020] text-lavender"
                            : index === 2
                              ? "bg-orange-100 text-orange-700"
                              : "bg-[#1C2224] text-lavender/60"
                      )}
                    >
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="truncate text-[11px] font-semibold text-ivory">
                          {product.productName}
                        </p>
                        <p className="shrink-0 text-[11px] font-bold text-gold">
                          {formatRupiah(product.revenue)}
                        </p>
                      </div>
                      <div className="mt-1 flex items-center gap-2">
                        <div className="h-1 flex-1 overflow-hidden rounded-full bg-[#1C2224]">
                          <div
                            className="bar-grow h-full rounded-full bg-gradient-to-r from-[#4E9B78] to-[#1E5B45]"
                            style={{
                              animationDelay: `${index * 40}ms`,
                              width: `${Math.max(4, (product.revenue / topRevenue) * 100)}%`,
                            }}
                          />
                        </div>
                        <span className="shrink-0 text-[9px] text-lavender/60">
                          {formatNumber(product.quantity)} terjual
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        {/* Log harga */}
        <section className="card anim-rise overflow-hidden" style={{ animationDelay: "300ms" }}>
          <div className="flex items-center justify-between border-b border-gold/15 px-4 py-3.5 sm:px-5">
            <div>
              <h2 className="text-sm font-bold tracking-tight text-ivory">Log Perubahan Harga Terbaru</h2>
              <p className="text-[10px] text-lavender">Audit trail perubahan harga katalog</p>
            </div>
            <span className="badge border border-gold/15 bg-[#1C2224] text-lavender">12 terakhir</span>
          </div>

          {data.priceLogs.length === 0 ? (
            <div className="flex flex-col items-center px-5 py-12 text-center">
              <FileSpreadsheet className="h-8 w-8 text-gold/25" />
              <p className="mt-2 text-xs font-semibold text-lavender">Belum ada perubahan harga</p>
              <p className="mt-0.5 text-[10px] text-lavender/60">
                Setiap perubahan harga oleh admin akan tercatat di sini.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px]">
                <thead>
                  <tr className="border-b border-[#2E8B57]/15 bg-[#0E1712] text-[9px] font-bold uppercase tracking-wider text-gold">
                    <th className="px-4 py-2.5">Barang</th>
                    <th className="px-4 py-2.5 text-right">Harga Lama</th>
                    <th className="px-4 py-2.5 text-right">Harga Baru</th>
                    <th className="px-4 py-2.5">Oleh</th>
                    <th className="px-4 py-2.5">Waktu</th>
                  </tr>
                </thead>
                <tbody>
                  {data.priceLogs.map((log) => (
                    <tr key={log.id} className="border-b border-white/5 last:border-0">
                      <td className="px-4 py-2.5">
                        <p className="font-medium text-ivory">{log.productName}</p>
                        <p className="text-[9px] text-lavender/60">per {log.unit}</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right text-lavender/50 line-through">
                        {log.oldPrice === 0 ? "—" : formatRupiah(log.oldPrice)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right font-semibold text-gold">
                        {formatRupiah(log.newPrice)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-lavender">{log.changedBy}</td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-lavender/60">
                        {formatDateTime(log.changedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Export */}
        <section className="card anim-rise h-fit p-4 sm:p-5" style={{ animationDelay: "360ms" }}>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1C2224] text-gold ring-1 ring-gold/25">
              <FileSpreadsheet className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold tracking-tight text-ivory">Export Laporan</h2>
              <p className="text-[10px] text-lavender">CSV / Excel sesuai rentang tanggal</p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="export-from" className="label">Dari Tanggal</label>
              <div className="relative">
                <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-lavender/60" />
                <input
                  id="export-from"
                  type="date"
                  value={exportFrom}
                  onChange={(event) => setExportFrom(event.target.value)}
                  className="input pl-9 text-xs"
                />
              </div>
            </div>
            <div>
              <label htmlFor="export-to" className="label">Sampai Tanggal</label>
              <div className="relative">
                <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-lavender/60" />
                <input
                  id="export-to"
                  type="date"
                  value={exportTo}
                  onChange={(event) => setExportTo(event.target.value)}
                  className="input pl-9 text-xs"
                />
              </div>
            </div>
          </div>

          <div className="mt-2 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                const end = new Date();
                const start = new Date();
                start.setDate(start.getDate() - 6);
                setExportFrom(toDateInputValue(start));
                setExportTo(toDateInputValue(end));
              }}
              className="btn-ghost"
            >
              7 hari
            </button>
            <button
              type="button"
              onClick={() => {
                const end = new Date();
                setExportFrom(toDateInputValue(new Date(end.getFullYear(), end.getMonth(), 1)));
                setExportTo(toDateInputValue(end));
              }}
              className="btn-ghost"
            >
              Bulan ini
            </button>
            <button
              type="button"
              onClick={() => {
                const end = new Date();
                const start = new Date();
                start.setDate(start.getDate() - 29);
                setExportFrom(toDateInputValue(start));
                setExportTo(toDateInputValue(end));
              }}
              className="btn-ghost"
            >
              30 hari
            </button>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleExport("xlsx")}
              className="btn-primary px-3 text-xs"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Unduh Excel
            </button>
            <button
              type="button"
              onClick={() => handleExport("csv")}
              className="btn-secondary px-3 text-xs"
            >
              <Download className="h-4 w-4" />
              Unduh CSV
            </button>
          </div>
          <p className="mt-2 text-center text-[9px] leading-relaxed text-lavender/60">
            Excel sudah diformat rapi (lebar kolom, tanggal, dan total). CSV memakai pemisah titik koma.
          </p>

          <div className="mt-4 rounded-xl border border-gold/25 bg-[#1C2224]/70 p-3">
            <p className="text-[10px] font-semibold text-ivory">Ringkasan piutang</p>
            <p className="mt-1 text-lg font-bold text-champagne">
              {formatRupiah(data.kpi.outstandingReceivables)}
            </p>
            <p className="text-[10px] text-gold">
              {data.kpi.outstandingCount} nota belum lunas
            </p>
            <Link
              href="/transaksi"
              className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold text-champagne hover:underline"
            >
              Tindak lanjuti
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ payload: SeriesPoint }>;
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;
  return (
    <div className="rounded-xl border border-gold/30 bg-[#14181A]/95 px-3 py-2 shadow-card backdrop-blur-md">
      <p className="text-[10px] font-semibold text-lavender">{label}</p>
      <p className="mt-1 text-xs font-bold tabular-nums text-gold">{formatRupiah(point.revenue)}</p>
      <p className="text-[10px] text-lavender/70">{point.orders} transaksi</p>
    </div>
  );
}
