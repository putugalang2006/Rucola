import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/api";
import { dateKey, dayLabel, startOfDay } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET() {
  const { user, response } = await requireApiAdmin();
  if (!user) return response;

  const now = new Date();
  const todayStart = startOfDay(now);
  const tomorrowStart = new Date(todayStart.getTime() + 86400000);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const yearStart = new Date(now.getFullYear(), now.getMonth() - 11, 1);
  const thirtyDaysAgo = new Date(todayStart.getTime() - 29 * 86400000);
  // Pesanan yang dibatalkan tidak dihitung sebagai omzet/piutang.
  const notCancelled = { not: "APPROVED" } as const;

  const [
    todayAgg,
    monthAgg,
    monthOrders,
    yearOrders,
    totalTransactions,
    outstandingAgg,
    recentOrders,
    topProductsRaw,
    priceLogs,
  ] = await Promise.all([
    prisma.order.aggregate({
      where: { createdAt: { gte: todayStart, lt: tomorrowStart }, cancelStatus: notCancelled },
      _sum: { totalAmount: true },
      _count: { _all: true },
    }),
    prisma.order.aggregate({
      where: { createdAt: { gte: monthStart }, cancelStatus: notCancelled },
      _sum: { totalAmount: true },
      _count: { _all: true },
    }),
    prisma.order.findMany({
      where: {
        createdAt: { gte: monthStart, lt: nextMonthStart },
        cancelStatus: notCancelled,
      },
      select: { createdAt: true, totalAmount: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.order.findMany({
      where: {
        createdAt: { gte: yearStart, lt: nextMonthStart },
        cancelStatus: notCancelled,
      },
      select: { createdAt: true, totalAmount: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.order.count(),
    prisma.order.aggregate({
      where: { paymentStatus: "BELUM_LUNAS", cancelStatus: notCancelled },
      _sum: { totalAmount: true },
      _count: { _all: true },
    }),
    prisma.order.findMany({
      where: { createdAt: { gte: thirtyDaysAgo }, cancelStatus: notCancelled },
      select: { createdAt: true, totalAmount: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.orderItem.groupBy({
      by: ["productName"],
      where: { order: { is: { cancelStatus: notCancelled } } },
      _sum: { subtotal: true, quantity: true },
      orderBy: { _sum: { subtotal: "desc" } },
      take: 10,
    }),
    prisma.priceLog.findMany({
      orderBy: { changedAt: "desc" },
      take: 12,
      include: { product: { select: { name: true, unit: true } } },
    }),
  ]);

  const buckets = new Map<string, { revenue: number; orders: number }>();
  for (let i = 29; i >= 0; i--) {
    const date = new Date(todayStart.getTime() - i * 86400000);
    buckets.set(dateKey(date), { revenue: 0, orders: 0 });
  }

  for (const order of recentOrders) {
    const key = dateKey(order.createdAt);
    const bucket = buckets.get(key);
    if (bucket) {
      bucket.revenue += order.totalAmount;
      bucket.orders += 1;
    }
  }

  const series30 = Array.from(buckets.entries()).map(([key, value]) => {
    const year = Number(key.slice(0, 4));
    const month = Number(key.slice(4, 6)) - 1;
    const day = Number(key.slice(6, 8));
    const date = new Date(year, month, day);
    return {
      date: key,
      label: dayLabel(date),
      revenue: value.revenue,
      orders: value.orders,
    };
  });

  const series7 = series30.slice(-7);

  const monthBuckets = new Map<string, { revenue: number; orders: number }>();
  for (const order of monthOrders) {
    const key = dateKey(order.createdAt);
    const bucket = monthBuckets.get(key) ?? { revenue: 0, orders: 0 };
    bucket.revenue += order.totalAmount;
    bucket.orders += 1;
    monthBuckets.set(key, bucket);
  }

  // Rekap bulanan hanya memuat tanggal yang benar-benar memiliki penjualan.
  const monthSeries = Array.from(monthBuckets.entries())
    .filter(([, value]) => value.orders > 0 || value.revenue > 0)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => {
      const year = Number(key.slice(0, 4));
      const month = Number(key.slice(4, 6)) - 1;
      const day = Number(key.slice(6, 8));
      const date = new Date(year, month, day);
      return {
        date: key,
        label: dayLabel(date),
        revenue: value.revenue,
        orders: value.orders,
      };
    });

  const monthPeriod = {
    start: dateKey(monthStart),
    end: dateKey(new Date(nextMonthStart.getTime() - 1)),
    label: new Intl.DateTimeFormat("id-ID", {
      month: "long",
      year: "numeric",
    }).format(monthStart),
  };

  // Tren 1 tahun: 12 bulan terakhir (termasuk bulan berjalan), dikelompokkan per bulan.
  const monthKey = (date: Date) =>
    `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, "0")}`;
  const yearBuckets = new Map<string, { revenue: number; orders: number }>();
  for (let i = 11; i >= 0; i -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    yearBuckets.set(monthKey(date), { revenue: 0, orders: 0 });
  }
  for (const order of yearOrders) {
    const bucket = yearBuckets.get(monthKey(order.createdAt));
    if (bucket) {
      bucket.revenue += order.totalAmount;
      bucket.orders += 1;
    }
  }
  const seriesYear = Array.from(yearBuckets.entries()).map(([key, value]) => {
    const year = Number(key.slice(0, 4));
    const month = Number(key.slice(4, 6)) - 1;
    const date = new Date(year, month, 1);
    return {
      date: key,
      label: new Intl.DateTimeFormat("id-ID", {
        month: "short",
        year: "2-digit",
      }).format(date),
      revenue: value.revenue,
      orders: value.orders,
    };
  });

  return NextResponse.json({
    kpi: {
      todayRevenue: todayAgg._sum.totalAmount ?? 0,
      todayTransactions: todayAgg._count._all,
      monthRevenue: monthAgg._sum.totalAmount ?? 0,
      monthTransactions: monthAgg._count._all,
      totalTransactions,
      outstandingReceivables: outstandingAgg._sum.totalAmount ?? 0,
      outstandingCount: outstandingAgg._count._all,
    },
    series7,
    series30,
    seriesYear,
    monthSeries,
    monthPeriod,
    topProducts: topProductsRaw.map((item) => ({
      productName: item.productName,
      revenue: item._sum.subtotal ?? 0,
      quantity: item._sum.quantity ?? 0,
    })),
    priceLogs: priceLogs.map((log) => ({
      id: log.id,
      productName: log.product?.name ?? "(barang dihapus)",
      unit: log.product?.unit ?? "",
      oldPrice: log.oldPrice,
      newPrice: log.newPrice,
      changedBy: log.changedBy,
      changedAt: log.changedAt,
    })),
  });
}
