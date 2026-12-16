import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { COMPANY } from "./constants";
import {
  formatDate,
  formatDateTime,
  formatQty,
  formatRupiah,
} from "./utils";

export type SalesDetailItem = {
  productName: string;
  unit: string;
  price: number;
  quantity: number;
  subtotal: number;
};

export type SalesDetailOrder = {
  invoiceNumber: string;
  customerName: string;
  customerAddress?: string | null;
  shippingRegency?: string | null;
  createdAt: string | Date;
  paymentMethod?: string;
  paymentStatus?: string;
  cancelStatus?: string | null;
  discount?: number;
  shippingCost: number;
  totalAmount: number;
  items: SalesDetailItem[];
};

export type SalesDetailReportOptions = {
  orders: SalesDetailOrder[];
  periodStart: string;
  periodEnd: string;
  printedBy: string;
  generatedAt?: Date;
};

/* ------------------------------------------------------------------ *
 * Palet cetak — konsisten dengan nota & rekap RUCOLA.
 * ------------------------------------------------------------------ */
const INK: [number, number, number] = [18, 33, 27];
const MUTED: [number, number, number] = [99, 121, 109];
const EMERALD_DEEP: [number, number, number] = [15, 46, 35];
const EMERALD: [number, number, number] = [30, 91, 69];
const EMERALD_SOFT: [number, number, number] = [46, 139, 87];
const IVORY: [number, number, number] = [243, 247, 244];
const TINT: [number, number, number] = [246, 249, 247];
const LINE: [number, number, number] = [222, 234, 226];

const LOGO_SRC = "/nota-logo.png";
let cachedLogo: string | null = null;

async function loadLogo(): Promise<string | null> {
  if (cachedLogo) return cachedLogo;
  if (typeof window === "undefined") return null;

  try {
    const response = await fetch(LOGO_SRC, { cache: "force-cache" });
    if (!response.ok) return null;
    const blob = await response.blob();
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
    cachedLogo = dataUrl;
    return dataUrl;
  } catch {
    return null;
  }
}

function dateFromInput(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

function orderTime(order: SalesDetailOrder): number {
  const time = new Date(order.createdAt).getTime();
  return Number.isNaN(time) ? 0 : time;
}

function detailLines(order: SalesDetailOrder): string {
  if (!order.items.length) return "—";
  return order.items
    .map(
      (item, index) =>
        `${index + 1}. ${item.productName} (${formatQty(item.quantity)} ${item.unit} x ${formatRupiah(
          item.price,
        )}) = ${formatRupiah(item.subtotal)}`,
    )
    .join("\n");
}

function filePart(value: string): string {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? value
    : new Date().toISOString().slice(0, 10);
}

/**
 * Laporan penjualan rinci bergaya nota/invoice untuk seluruh transaksi pada
 * rentang tanggal terpilih. Total omzet dihitung di luar pesanan dibatalkan.
 */
export function createSalesDetailPdf(
  {
    orders,
    periodStart,
    periodEnd,
    printedBy,
    generatedAt = new Date(),
  }: SalesDetailReportOptions,
  logo?: string | null,
): jsPDF {
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const right = pageWidth - margin;
  const contentW = pageWidth - margin * 2;
  const printName = printedBy.trim() || "Admin";

  const activeOrders = orders
    .filter((order) => order.cancelStatus !== "APPROVED")
    .slice()
    .sort((a, b) => orderTime(a) - orderTime(b));

  const totalOmzet = activeOrders.reduce((sum, order) => sum + order.totalAmount, 0);
  const totalShipping = activeOrders.reduce((sum, order) => sum + order.shippingCost, 0);

  const startDate = dateFromInput(periodStart);
  const endDate = dateFromInput(periodEnd);
  const periodRange =
    startDate && endDate
      ? `${formatDate(startDate)} – ${formatDate(endDate)}`
      : `${periodStart} – ${periodEnd}`;

  doc.setProperties({
    title: "Laporan Penjualan RUCOLA",
    subject: `Rincian transaksi ${periodRange}`,
    author: printName,
    creator: "RUCOLA FOOD SUPLIER",
  });

  /** Header ringkas untuk halaman lanjutan. */
  const drawContinuationHeader = () => {
    doc.setFillColor(...EMERALD_DEEP);
    doc.rect(0, 0, pageWidth, 20, "F");
    doc.setFillColor(...EMERALD_SOFT);
    doc.rect(0, 20, pageWidth, 0.6, "F");

    if (logo) {
      doc.addImage(logo, "PNG", margin, 4, 12, 12, undefined, "FAST");
    } else {
      doc.setFillColor(...EMERALD);
      doc.roundedRect(margin, 4, 12, 12, 2, 2, "F");
      doc.setFont("times", "bold");
      doc.setFontSize(11);
      doc.setTextColor(...IVORY);
      doc.text("R", margin + 6, 12.4, { align: "center" });
    }

    doc.setFont("times", "bold");
    doc.setFontSize(11);
    doc.setTextColor(...IVORY);
    doc.text("RUCOLA", margin + 15, 11.5, { charSpace: 1 });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(5.6);
    doc.setTextColor(169, 203, 184);
    doc.text("FOOD SUPLIER", margin + 15.4, 15.6, { charSpace: 1.6 });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.2);
    doc.setTextColor(...IVORY);
    doc.text("LAPORAN PENJUALAN", right, 10.5, { align: "right" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.4);
    doc.setTextColor(199, 220, 208);
    doc.text(periodRange, right, 15, { align: "right" });
  };

  /* ---------------- Header emerald ---------------- */
  doc.setFillColor(...EMERALD_DEEP);
  doc.rect(0, 0, pageWidth, 42, "F");
  doc.setFillColor(...EMERALD_SOFT);
  doc.rect(0, 42, pageWidth, 0.7, "F");

  const logoBox = 26;
  if (logo) {
    doc.addImage(logo, "PNG", margin, 8, logoBox, logoBox, undefined, "FAST");
  } else {
    doc.setFillColor(...EMERALD);
    doc.roundedRect(margin, 8, logoBox, logoBox, 3, 3, "F");
    doc.setFont("times", "bold");
    doc.setFontSize(22);
    doc.setTextColor(...IVORY);
    doc.text("R", margin + logoBox / 2, 25.5, { align: "center" });
  }

  doc.setFont("times", "bold");
  doc.setFontSize(22);
  doc.setTextColor(...IVORY);
  doc.text("RUCOLA", margin + 31, 19, { charSpace: 1.4 });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.6);
  doc.setTextColor(169, 203, 184);
  doc.text("FOOD SUPLIER", margin + 31.5, 25, { charSpace: 2.6 });

  doc.setDrawColor(...EMERALD_SOFT);
  doc.setLineWidth(0.35);
  doc.line(margin + 31.5, 28, margin + 62, 28);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.8);
  doc.setTextColor(199, 220, 208);
  doc.text(`${COMPANY.location}  |  Telp: ${COMPANY.phone}`, margin + 31.5, 32.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.6);
  doc.setTextColor(169, 203, 184);
  doc.text("DOKUMEN PENJUALAN", right, 13.5, { align: "right" });

  doc.setFont("times", "bold");
  doc.setFontSize(15.5);
  doc.setTextColor(...IVORY);
  doc.text("LAPORAN PENJUALAN", right, 21.5, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.setTextColor(199, 220, 208);
  doc.text(`Periode ${periodRange}`, right, 27.3, { align: "right" });

  doc.setFontSize(6.2);
  doc.text(
    `${activeOrders.length} transaksi  •  ${formatDateTime(generatedAt)}`,
    right,
    32.3,
    { align: "right" },
  );

  /* ---------------- Tabel transaksi ---------------- */
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.3);
  doc.setTextColor(...MUTED);
  doc.text("DAFTAR TRANSAKSI", margin, 52, { charSpace: 1.3 });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6);
  doc.text("Pesanan dibatalkan tidak dihitung", right, 52, { align: "right" });

  const body =
    activeOrders.length > 0
      ? activeOrders.map((order, index) => [
          String(index + 1).padStart(2, "0"),
          order.invoiceNumber,
          formatDate(order.createdAt),
          order.customerName,
          detailLines(order),
          formatRupiah(order.shippingCost),
          formatRupiah(order.totalAmount),
        ])
      : [["", "", "", "", "Tidak ada transaksi pada periode ini.", "", ""]];

  autoTable(doc, {
    startY: 57,
    margin: { left: margin, right: margin, top: 36, bottom: 22 },
    head: [["NO", "NOMOR INVOICE", "TANGGAL", "PELANGGAN", "RINCIAN BARANG", "ONGKIR", "TOTAL"]],
    body,
    theme: "grid",
    styles: {
      font: "helvetica",
      fontSize: 6.9,
      cellPadding: { top: 1.5, bottom: 1.5, left: 1.8, right: 1.8 },
      textColor: INK,
      lineColor: LINE,
      lineWidth: 0.12,
      valign: "top",
      overflow: "linebreak",
    },
    headStyles: {
      fillColor: EMERALD_DEEP,
      textColor: [220, 235, 226],
      fontStyle: "bold",
      fontSize: 6.1,
      cellPadding: { top: 2.2, bottom: 2.2, left: 1.8, right: 1.8 },
    },
    alternateRowStyles: {
      fillColor: [250, 252, 250],
    },
    columnStyles: {
      0: { cellWidth: 8, halign: "center" },
      1: { cellWidth: 33 },
      2: { cellWidth: 21 },
      3: { cellWidth: 27 },
      4: { cellWidth: "auto" },
      5: { cellWidth: 18, halign: "right" },
      6: { cellWidth: 24, halign: "right" },
    },
    rowPageBreak: "avoid",
    didDrawPage: (data) => {
      if (data.pageNumber > 1) drawContinuationHeader();
    },
  });

  type AutoTableDoc = jsPDF & { lastAutoTable?: { finalY: number } };
  let y = ((doc as AutoTableDoc).lastAutoTable?.finalY ?? 57) + 7;

  /* ---------------- Total omzet + tanda tangan ---------------- */
  if (y + 64 > pageHeight - 18) {
    doc.addPage();
    drawContinuationHeader();
    y = 34;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.2);
  doc.setTextColor(...MUTED);
  doc.text("REKAP PERIODE", margin, y + 4, { charSpace: 1.2 });

  const infoRows: Array<[string, string]> = [
    ["Jumlah transaksi", `${activeOrders.length} transaksi`],
    ["Total ongkir", formatRupiah(totalShipping)],
  ];
  let infoY = y + 10;
  for (const [label, value] of infoRows) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.4);
    doc.setTextColor(...MUTED);
    doc.text(label, margin, infoY);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...INK);
    doc.text(value, right - 86, infoY, { align: "right" });
    infoY += 5.5;
  }
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.2);
  doc.setTextColor(...MUTED);
  doc.text("Pesanan berstatus dibatalkan tidak dimasukkan ke total omzet.", margin, infoY + 1);

  const totalBoxW = 80;
  const totalBoxX = right - totalBoxW;
  const totalBoxH = 24;
  doc.setFillColor(...EMERALD_DEEP);
  doc.roundedRect(totalBoxX, y, totalBoxW, totalBoxH, 2.5, 2.5, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.2);
  doc.setTextColor(169, 203, 184);
  doc.text("TOTAL OMZET PERIODE", totalBoxX + 5, y + 6.4, { charSpace: 0.8 });

  let totalSize = 15;
  doc.setFontSize(totalSize);
  const totalText = formatRupiah(totalOmzet);
  while (doc.getTextWidth(totalText) > totalBoxW - 10 && totalSize > 8) {
    totalSize -= 0.4;
    doc.setFontSize(totalSize);
  }
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...IVORY);
  doc.text(totalText, totalBoxX + 5, y + 17);

  /* ---------------- Tanda tangan pencetak ---------------- */
  const sigY = y + totalBoxH + 10;
  const sigW = 64;
  const sigX = right - sigW;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.4);
  doc.setTextColor(...MUTED);
  doc.text("Dicetak oleh,", sigX, sigY);

  doc.setDrawColor(...LINE);
  doc.setLineWidth(0.25);
  doc.setLineDashPattern([1, 1], 0);
  doc.line(sigX, sigY + 16, sigX + sigW, sigY + 16);
  doc.setLineDashPattern([], 0);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  doc.setTextColor(...INK);
  doc.text(printName, sigX + sigW / 2, sigY + 21.4, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.2);
  doc.setTextColor(...MUTED);
  doc.text(`Tanggal cetak: ${formatDateTime(generatedAt)}`, sigX + sigW / 2, sigY + 25.2, {
    align: "center",
  });

  /* ---------------- Footer semua halaman ---------------- */
  const pageCount = doc.getNumberOfPages();
  for (let pageIndex = 1; pageIndex <= pageCount; pageIndex += 1) {
    doc.setPage(pageIndex);

    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.25);
    doc.line(margin, pageHeight - 15, right, pageHeight - 15);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.2);
    doc.setTextColor(...MUTED);
    doc.text(
      `${COMPANY.name}  |  ${COMPANY.location}  |  ${COMPANY.phone}`,
      margin,
      pageHeight - 9.5,
    );
    doc.text(`Dicetak oleh: ${printName}`, pageWidth / 2, pageHeight - 9.5, {
      align: "center",
    });
    doc.text(`Hal. ${pageIndex} / ${pageCount}`, right, pageHeight - 9.5, {
      align: "right",
    });
  }

  return doc;
}

export type SalesDetailReportDocument = {
  blob: Blob;
  fileName: string;
};

export async function createSalesDetailReportDocument(
  options: SalesDetailReportOptions,
): Promise<SalesDetailReportDocument> {
  const logo = await loadLogo();
  const doc = createSalesDetailPdf(options, logo);
  return {
    blob: doc.output("blob"),
    fileName: `Laporan-Penjualan-Rucola-${filePart(options.periodStart)}_${filePart(
      options.periodEnd,
    )}.pdf`,
  };
}