import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin, apiError } from "@/lib/api";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

function csvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '""';
  return `"${String(value).replace(/"/g, '""')}"`;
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
    "Rincian Barang",
    "Diskon (Rp)",
    "Ongkir (Rp)",
    "Total (Rp)",
    "Dibuat Oleh",
  ];

  const lines: string[] = [header.map(csvCell).join(",")];
  let grandTotal = 0;

  orders.forEach((order, index) => {
    grandTotal += order.totalAmount;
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
        formatDate(order.createdAt),
        formatDate(order.deliveryDate),
        order.customerName,
        order.customerAddress ?? "",
        order.paymentMethod,
        order.paymentStatus,
        detail,
        order.discount,
        order.shippingCost,
        order.totalAmount,
        order.createdBy,
      ]
        .map(csvCell)
        .join(",")
    );
  });

  lines.push("");
  lines.push(
    [csvCell(""), csvCell(""), csvCell(""), csvCell(""), csvCell(""), csvCell(""), csvCell(""), csvCell(""), csvCell("TOTAL"), csvCell(""), csvCell(""), csvCell(grandTotal), csvCell("")].join(",")
  );
  lines.push(
    [csvCell(""), csvCell("Jumlah transaksi"), csvCell(orders.length)].join(",")
  );

  const csv = `\uFEFF${lines.join("\r\n")}`;
  const filename = `Laporan-Rucola-${fromParam ?? from.toISOString().slice(0, 10)}_${toParam ?? to.toISOString().slice(0, 10)}.csv`;

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
