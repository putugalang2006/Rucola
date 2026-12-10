import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin, apiError } from "@/lib/api";
import {
  CANCEL_STATUS_LABEL,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
} from "@/lib/constants";
import { toDateInputValue } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** Excel locale Indonesia memakai titik koma sebagai pemisah kolom. */
const DELIMITER = ";";

function csvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '""';
  return `"${String(value).replace(/"/g, '""')}"`;
}

function csvDate(value: string | Date | null | undefined): string {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return toDateInputValue(date);
}

export async function GET(request: Request) {
  const { user, response } = await requireApiAdmin();
  if (!user) return response;

  const url = new URL(request.url);
  const now = new Date();
  const defaultFrom = new Date(now.getFullYear(), now.getMonth(), 1);
  const fromParam = url.searchParams.get("from");
  const toParam = url.searchParams.get("to");

  const from = fromParam ? new Date(`${fromParam}T00:00:00`) : defaultFrom;
  const to = toParam ? new Date(`${toParam}T23:59:59.999`) : now;

  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
    return apiError("Rentang tanggal tidak valid.");
  }
  if (from > to) {
    return apiError("Tanggal awal tidak boleh melebihi tanggal akhir.");
  }

  const orders = await prisma.order.findMany({
    where: { createdAt: { gte: from, lte: to } },
    include: { items: true },
    orderBy: { createdAt: "asc" },
  });

  const header = [
    "No",
    "Nomor Invoice",
    "Tanggal Transaksi",
    "Tanggal Kirim",
    "Pelanggan",
    "Alamat",
    "Metode Pembayaran",
    "Status Pembayaran",
    "Status Pesanan",
    "Alasan Pembatalan",
    "Rincian Barang",
    "Diskon (Rp)",
    "Ongkir (Rp)",
    "Total (Rp)",
    "Dibuat Oleh",
  ];

  const lines: string[] = ["sep=;", header.map(csvCell).join(DELIMITER)];
  let grandTotal = 0;
  let cancelledCount = 0;

  orders.forEach((order, index) => {
    const cancelled = order.cancelStatus === "APPROVED";
    if (cancelled) cancelledCount += 1;
    else grandTotal += order.totalAmount;
    const detail = order.items
      .map(
        (item) =>
          `${item.productName} (${item.quantity} ${item.unit} x Rp ${item.price.toLocaleString("id-ID")}) = Rp ${item.subtotal.toLocaleString("id-ID")}`
      )
      .join("; ");

    lines.push(
      [
        index + 1,
        order.invoiceNumber,
        csvDate(order.createdAt),
        csvDate(order.deliveryDate),
        order.customerName,
        order.customerAddress ?? "",
        PAYMENT_METHOD_LABEL[order.paymentMethod] ?? order.paymentMethod,
        PAYMENT_STATUS_LABEL[order.paymentStatus] ?? order.paymentStatus,
        CANCEL_STATUS_LABEL[order.cancelStatus] ?? "Aktif",
        order.cancelStatus === "APPROVED" || order.cancelStatus === "PENDING"
          ? order.cancelReason ?? ""
          : "",
        detail,
        order.discount,
        order.shippingCost,
        order.totalAmount,
        order.createdBy,
      ]
        .map(csvCell)
        .join(DELIMITER)
    );
  });

  lines.push("");
  lines.push(
    [
      csvCell(""),
      csvCell(""),
      csvCell(""),
      csvCell(""),
      csvCell(""),
      csvCell(""),
      csvCell(""),
      csvCell(""),
      csvCell(""),
      csvCell(""),
      csvCell("TOTAL"),
      csvCell(""),
      csvCell(""),
      csvCell(grandTotal),
      csvCell(""),
    ].join(DELIMITER)
  );
  lines.push(
    [
      csvCell(""),
      csvCell("Jumlah transaksi"),
      csvCell(orders.length),
      ...Array.from({ length: 12 }, () => csvCell("")),
    ].join(DELIMITER)
  );
  lines.push(
    [
      csvCell(""),
      csvCell("Transaksi dibatalkan"),
      csvCell(cancelledCount),
      ...Array.from({ length: 12 }, () => csvCell("")),
    ].join(DELIMITER)
  );

  const csv = lines.join("\r\n");
  const filename = `Laporan-Rucola-${fromParam ?? from.toISOString().slice(0, 10)}_${toParam ?? to.toISOString().slice(0, 10)}.csv`;

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
