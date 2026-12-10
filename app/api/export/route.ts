import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin, apiError } from "@/lib/api";
import {
  CANCEL_STATUS_LABEL,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
} from "@/lib/constants";
import { toDateInputValue } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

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

function excelDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(Date.UTC(year, month - 1, day));
  }
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return null;
  // Simpan tanggal lokal sebagai UTC midnight agar Excel tidak bergeser satu hari.
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
}

const INK = "FF12211B";
const MUTED = "FF63796D";
const EMERALD_DEEP = "FF0F2E23";
const EMERALD = "FF1E5B45";
const EMERALD_SOFT = "FF2E8B57";
const IVORY = "FFF3F7F4";
const TINT = "FFF6F9F7";
const LINE = "FFDEEAE2";

type ExcelOrder = {
  createdAt: Date;
  deliveryDate: Date;
  invoiceNumber: string;
  customerName: string;
  customerAddress: string | null;
  paymentMethod: string;
  paymentStatus: string;
  cancelStatus: string;
  cancelReason: string | null;
  discount: number;
  shippingCost: number;
  totalAmount: number;
  createdBy: string;
  items: Array<{
    productName: string;
    unit: string;
    price: number;
    quantity: number;
    subtotal: number;
  }>;
};

async function buildExcelExport(
  orders: ExcelOrder[],
  fromDate: string,
  toDate: string,
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "RUCOLA FOOD SUPLIER";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Laporan Penjualan", {
    views: [{ state: "frozen", ySplit: 5 }],
    pageSetup: {
      paperSize: 9, // A4
      orientation: "landscape",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      printTitlesRow: "5:5",
      margins: {
        left: 0.35,
        right: 0.35,
        top: 0.55,
        bottom: 0.55,
        header: 0.25,
        footer: 0.25,
      },
    },
  });

  const widths = [6, 24, 15, 15, 23, 38, 13, 16, 20, 30, 55, 13, 13, 16, 20];
  widths.forEach((width, index) => {
    sheet.getColumn(index + 1).width = width;
  });

  sheet.mergeCells("A1:O1");
  sheet.getCell("A1").value = "RUCOLA FOOD SUPLIER";
  sheet.getCell("A1").font = { name: "Calibri", size: 17, bold: true, color: { argb: IVORY } };
  sheet.getCell("A1").alignment = { vertical: "middle", horizontal: "center" };
  sheet.getCell("A1").fill = { type: "pattern", pattern: "solid", fgColor: { argb: EMERALD_DEEP } };
  sheet.getRow(1).height = 30;

  sheet.mergeCells("A2:O2");
  sheet.getCell("A2").value = `LAPORAN PENJUALAN  •  ${fromDate} s/d ${toDate}`;
  sheet.getCell("A2").font = { name: "Calibri", size: 11, bold: true, color: { argb: IVORY } };
  sheet.getCell("A2").alignment = { vertical: "middle", horizontal: "center" };
  sheet.getCell("A2").fill = { type: "pattern", pattern: "solid", fgColor: { argb: EMERALD } };
  sheet.getRow(2).height = 21;

  sheet.mergeCells("A3:O3");
  sheet.getCell("A3").value = `Dicetak ${new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date())}  •  RUCOLA FOOD SUPLIER  •  Bedugul - Denpasar  •  0815-2939-2014`;
  sheet.getCell("A3").font = { name: "Calibri", size: 9, color: { argb: MUTED } };
  sheet.getCell("A3").alignment = { vertical: "middle", horizontal: "center" };
  sheet.getCell("A3").fill = { type: "pattern", pattern: "solid", fgColor: { argb: TINT } };
  sheet.getRow(3).height = 19;
  sheet.getRow(4).height = 7;

  const headers = [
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
  const headerRow = sheet.getRow(5);
  headers.forEach((header, index) => {
    const cell = headerRow.getCell(index + 1);
    cell.value = header;
    cell.font = { name: "Calibri", size: 9.5, bold: true, color: { argb: IVORY } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: EMERALD_DEEP } };
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    cell.border = { bottom: { style: "medium", color: { argb: EMERALD_SOFT } } };
  });
  headerRow.height = 32;

  let grandTotal = 0;
  let cancelledCount = 0;

  orders.forEach((order, index) => {
    const rowNumber = 6 + index;
    const row = sheet.getRow(rowNumber);
    const cancelled = order.cancelStatus === "APPROVED";
    if (cancelled) cancelledCount += 1;
    else grandTotal += order.totalAmount;

    const detail = order.items
      .map(
        (item) =>
          `${item.productName} (${item.quantity} ${item.unit} x Rp ${item.price.toLocaleString("id-ID")}) = Rp ${item.subtotal.toLocaleString("id-ID")}`,
      )
      .join("\n");

    const values: Array<string | number | Date | null> = [
      index + 1,
      order.invoiceNumber,
      excelDate(order.createdAt),
      excelDate(order.deliveryDate),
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
    ];
    values.forEach((value, columnIndex) => {
      row.getCell(columnIndex + 1).value = value;
    });

    row.height = Math.min(
      78,
      Math.max(
        23,
        Math.ceil(
          Math.max(
            detail.length / 58,
            (order.customerAddress?.length ?? 0) / 38,
            (order.cancelReason?.length ?? 0) / 30,
          ),
        ) *
          13 +
          6,
      ),
    );

    for (let column = 1; column <= 15; column += 1) {
      const cell = row.getCell(column);
      cell.font = { name: "Calibri", size: 9.5, color: { argb: INK } };
      cell.alignment = {
        vertical: "top",
        wrapText: [6, 10, 11].includes(column),
      };
      cell.border = { bottom: { style: "thin", color: { argb: LINE } } };
      if (index % 2 === 1) {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: TINT } };
      }
    }

    row.getCell(1).alignment = { horizontal: "center", vertical: "top" };
    row.getCell(2).font = { name: "Calibri", size: 9.5, bold: true, color: { argb: INK } };
    row.getCell(3).numFmt = "dd/mm/yyyy";
    row.getCell(3).alignment = { horizontal: "center", vertical: "top" };
    row.getCell(4).numFmt = "dd/mm/yyyy";
    row.getCell(4).alignment = { horizontal: "center", vertical: "top" };
    for (const column of [12, 13, 14]) {
      row.getCell(column).numFmt = "#,##0";
      row.getCell(column).alignment = { horizontal: "right", vertical: "top" };
    }
    row.getCell(14).font = { name: "Calibri", size: 9.5, bold: true, color: { argb: INK } };
    if (cancelled) {
      row.getCell(9).font = { name: "Calibri", size: 9.5, bold: true, color: { argb: "FF9E3434" } };
    }
  });

  const lastDataRow = 5 + orders.length;
  sheet.autoFilter = {
    from: { row: 5, column: 1 },
    to: { row: Math.max(5, lastDataRow), column: 15 },
  };

  const totalRowNumber = lastDataRow + 2;
  sheet.mergeCells(totalRowNumber, 1, totalRowNumber, 13);
  const totalRow = sheet.getRow(totalRowNumber);
  totalRow.getCell(1).value = "TOTAL OMZET (DI LUAR PESANAN DIBATALKAN)";
  totalRow.getCell(1).alignment = { horizontal: "right", vertical: "middle" };
  totalRow.getCell(1).font = { name: "Calibri", size: 10.5, bold: true, color: { argb: IVORY } };
  totalRow.getCell(14).value = grandTotal;
  totalRow.getCell(14).numFmt = "#,##0";
  totalRow.getCell(14).font = { name: "Calibri", size: 11, bold: true, color: { argb: IVORY } };
  totalRow.getCell(14).alignment = { horizontal: "right", vertical: "middle" };
  for (let column = 1; column <= 15; column += 1) {
    totalRow.getCell(column).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: EMERALD_DEEP },
    };
  }
  totalRow.height = 25;

  const summaryRow = sheet.getRow(totalRowNumber + 1);
  summaryRow.getCell(2).value = "Jumlah transaksi";
  summaryRow.getCell(3).value = orders.length;
  summaryRow.getCell(5).value = "Transaksi dibatalkan";
  summaryRow.getCell(6).value = cancelledCount;
  summaryRow.getCell(8).value = "Total baris data";
  summaryRow.getCell(9).value = orders.length;
  for (const column of [2, 5, 8]) {
    summaryRow.getCell(column).font = { name: "Calibri", size: 9, color: { argb: MUTED } };
  }
  for (const column of [3, 6, 9]) {
    summaryRow.getCell(column).font = { name: "Calibri", size: 9.5, bold: true, color: { argb: INK } };
    summaryRow.getCell(column).alignment = { horizontal: "center" };
  }
  summaryRow.height = 20;

  sheet.headerFooter.oddFooter = "&L RUCOLA FOOD SUPLIER&R Halaman &P / &N";
  sheet.pageSetup.printArea = `A1:O${summaryRow.number}`;

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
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

  const format = url.searchParams.get("format");
  if (format === "xlsx") {
    const fromLabel = fromParam ?? toDateInputValue(from);
    const toLabel = toParam ?? toDateInputValue(to);
    const buffer = await buildExcelExport(orders, fromLabel, toLabel);
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="Laporan-Rucola-${fromLabel}_${toLabel}.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  }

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
