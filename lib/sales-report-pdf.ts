import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { COMPANY } from "./constants";
import { formatDate, formatDateTime, formatNumber, formatRupiah } from "./utils";

export type SalesReportPoint = {
  date: string;
  label: string;
  revenue: number;
  orders: number;
};

export type SalesReportDays = 7 | 14 | 30;

export type SalesReportOptions = {
  days: SalesReportDays;
  series: SalesReportPoint[];
  generatedAt?: Date;
};

/* ------------------------------------------------------------------ *
 * Palet cetak — konsisten dengan nota RUCOLA.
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

function dateFromKey(key: string): Date | null {
  if (!/^\d{8}$/.test(key)) return null;
  const date = new Date(
    Number(key.slice(0, 4)),
    Number(key.slice(4, 6)) - 1,
    Number(key.slice(6, 8)),
  );
  return Number.isNaN(date.getTime()) ? null : date;
}

function tableDate(key: string): string {
  const date = dateFromKey(key);
  if (!date) return key;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function fileDate(key: string): string {
  if (/^\d{8}$/.test(key)) {
    return `${key.slice(0, 4)}-${key.slice(4, 6)}-${key.slice(6, 8)}`;
  }
  return new Date().toISOString().slice(0, 10);
}

/**
 * Membuat laporan penjualan A4 satu halaman.
 * Total omzet dihitung dari data dashboard yang sama (di luar pesanan dibatalkan).
 */
export function createSalesReportPdf(
  { days, series, generatedAt = new Date() }: SalesReportOptions,
  logo?: string | null,
): jsPDF {
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const right = pageWidth - margin;
  const contentW = pageWidth - margin * 2;

  const totalRevenue = series.reduce(
    (sum, point) => sum + (Number.isFinite(point.revenue) ? point.revenue : 0),
    0,
  );
  const totalOrders = series.reduce(
    (sum, point) => sum + (Number.isFinite(point.orders) ? point.orders : 0),
    0,
  );
  const activeDays = series.filter((point) => point.revenue > 0).length;
  const averageDaily = series.length > 0 ? totalRevenue / series.length : 0;
  const averageTicket = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  const firstDate = dateFromKey(series[0]?.date ?? "");
  const lastDate = dateFromKey(series[series.length - 1]?.date ?? "");
  const periodRange =
    firstDate && lastDate
      ? `${formatDate(firstDate)} – ${formatDate(lastDate)}`
      : `${series.length} hari`;

  const bestDay = series.reduce<SalesReportPoint | null>((best, point) => {
    if (!best || point.revenue > best.revenue) return point;
    return best;
  }, null);
  const bestDate = bestDay ? dateFromKey(bestDay.date) : null;

  /* ---------------- Header emerald ---------------- */
  doc.setFillColor(...EMERALD_DEEP);
  doc.rect(0, 0, pageWidth, 44, "F");
  doc.setFillColor(...EMERALD_SOFT);
  doc.rect(0, 44, pageWidth, 0.7, "F");

  const logoBox = 26;
  if (logo) {
    doc.addImage(logo, "PNG", margin, 9, logoBox, logoBox, undefined, "FAST");
  } else {
    doc.setFillColor(...EMERALD);
    doc.roundedRect(margin, 9, logoBox, logoBox, 3, 3, "F");
    doc.setFont("times", "bold");
    doc.setFontSize(22);
    doc.setTextColor(...IVORY);
    doc.text("R", margin + logoBox / 2, 26.5, { align: "center" });
  }

  doc.setFont("times", "bold");
  doc.setFontSize(22);
  doc.setTextColor(...IVORY);
  doc.text("RUCOLA", margin + 31, 20, { charSpace: 1.4 });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.6);
  doc.setTextColor(169, 203, 184);
  doc.text("FOOD SUPLIER", margin + 31.5, 26, { charSpace: 2.6 });

  doc.setDrawColor(...EMERALD_SOFT);
  doc.setLineWidth(0.35);
  doc.line(margin + 31.5, 29, margin + 62, 29);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.8);
  doc.setTextColor(199, 220, 208);
  doc.text(`${COMPANY.location}  |  Telp: ${COMPANY.phone}`, margin + 31.5, 33.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.6);
  doc.setTextColor(169, 203, 184);
  doc.text("LAPORAN PENJUALAN", right, 14.5, { align: "right", charSpace: 1.4 });

  doc.setFont("times", "bold");
  doc.setFontSize(17);
  doc.setTextColor(...IVORY);
  doc.text(`${days} HARI TERAKHIR`, right, 23, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.setTextColor(199, 220, 208);
  doc.text(periodRange, right, 29, { align: "right" });

  doc.setFontSize(6.2);
  doc.text(`Dibuat ${formatDateTime(generatedAt)}`, right, 34.5, { align: "right" });

  /* ---------------- Ringkasan ---------------- */
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.3);
  doc.setTextColor(...MUTED);
  doc.text("RINGKASAN PERIODE", margin, 53, { charSpace: 1.3 });
  doc.setDrawColor(...LINE);
  doc.setLineWidth(0.25);
  doc.line(margin + 36, 52.8, right, 52.8);

  const cards: Array<{ label: string; value: string; highlight?: boolean }> = [
    { label: "TOTAL OMZET", value: formatRupiah(totalRevenue), highlight: true },
    { label: "JUMLAH TRANSAKSI", value: formatNumber(totalOrders, 0) },
    { label: "RATA-RATA / HARI", value: formatRupiah(averageDaily) },
    { label: "RATA-RATA / TRANSAKSI", value: formatRupiah(averageTicket) },
  ];
  const gap = 3;
  const cardW = (contentW - gap * (cards.length - 1)) / cards.length;
  const cardY = 57;
  const cardH = 25;

  cards.forEach((card, index) => {
    const x = margin + index * (cardW + gap);
    if (card.highlight) {
      doc.setFillColor(...EMERALD_DEEP);
      doc.roundedRect(x, cardY, cardW, cardH, 2.5, 2.5, "F");
    } else {
      doc.setFillColor(...TINT);
      doc.setDrawColor(...LINE);
      doc.setLineWidth(0.25);
      doc.roundedRect(x, cardY, cardW, cardH, 2.5, 2.5, "FD");
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(5.7);
    doc.setTextColor(card.highlight ? 169 : MUTED[0], card.highlight ? 203 : MUTED[1], card.highlight ? 184 : MUTED[2]);
    doc.text(card.label, x + 4, cardY + 6.5, { charSpace: 0.3 });

    let valueSize = 10.5;
    doc.setFontSize(valueSize);
    while (doc.getTextWidth(card.value) > cardW - 8 && valueSize > 6.5) {
      valueSize -= 0.3;
      doc.setFontSize(valueSize);
    }
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...(card.highlight ? IVORY : INK));
    doc.text(card.value, x + 4, cardY + 17.5);
  });

  /* ---------------- Tabel omzet harian ---------------- */
  const tableTop = 91;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.3);
  doc.setTextColor(...MUTED);
  doc.text("RINCIAN OMZET HARIAN", margin, tableTop - 2.5, { charSpace: 1.3 });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6);
  doc.text("Di luar pesanan yang dibatalkan", right, tableTop - 2.5, {
    align: "right",
  });

  const body = series.map((point) => {
    const contribution = totalRevenue > 0 ? (point.revenue / totalRevenue) * 100 : 0;
    return [
      tableDate(point.date),
      formatNumber(point.orders, 0),
      formatRupiah(point.revenue),
      `${formatNumber(contribution, 1)}%`,
    ];
  });

  autoTable(doc, {
    startY: tableTop,
    margin: { left: margin, right: margin, bottom: 20 },
    head: [["TANGGAL", "TRANSAKSI", "OMZET", "KONTRIBUSI"]],
    body,
    foot: [["TOTAL", formatNumber(totalOrders, 0), formatRupiah(totalRevenue), "100%"]],
    theme: "grid",
    styles: {
      font: "helvetica",
      fontSize: 7,
      cellPadding: { top: 0.9, bottom: 0.9, left: 2.4, right: 2.4 },
      textColor: INK,
      lineColor: LINE,
      lineWidth: 0.12,
      valign: "middle",
    },
    headStyles: {
      fillColor: EMERALD_DEEP,
      textColor: [220, 235, 226],
      fontStyle: "bold",
      fontSize: 6.2,
      cellPadding: { top: 2, bottom: 2, left: 2.4, right: 2.4 },
    },
    footStyles: {
      fillColor: EMERALD,
      textColor: IVORY,
      fontStyle: "bold",
      fontSize: 7,
      cellPadding: { top: 1.3, bottom: 1.3, left: 2.4, right: 2.4 },
    },
    alternateRowStyles: {
      fillColor: [250, 252, 250],
    },
    columnStyles: {
      0: { cellWidth: 82 },
      1: { cellWidth: 30, halign: "right" },
      2: { cellWidth: 48, halign: "right" },
      3: { cellWidth: 20, halign: "right" },
    },
  });

  type AutoTableDoc = jsPDF & { lastAutoTable?: { finalY: number } };
  let y = ((doc as AutoTableDoc).lastAutoTable?.finalY ?? tableTop) + 6;

  /* ---------------- Catatan periode ---------------- */
  const insight =
    bestDay && bestDay.revenue > 0 && bestDate
      ? `Hari terbaik: ${formatDate(bestDate)} • ${formatRupiah(bestDay.revenue)} dari ${formatNumber(
          bestDay.orders,
          0,
        )} transaksi • ${activeDays} dari ${series.length} hari memiliki penjualan.`
      : "Belum ada transaksi pada periode ini.";

  const insightH = 13;
  if (y + insightH < pageHeight - 18) {
    doc.setFillColor(...TINT);
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.25);
    doc.roundedRect(margin, y, contentW, insightH, 2.5, 2.5, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(5.8);
    doc.setTextColor(...MUTED);
    doc.text("CATATAN PERIODE", margin + 4, y + 4.5, { charSpace: 1.2 });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.8);
    doc.setTextColor(...INK);
    doc.text(insight, margin + 4, y + 9.4, { maxWidth: contentW - 8 });

    y += insightH + 4;
  }

  /* ---------------- Footer ---------------- */
  doc.setDrawColor(...LINE);
  doc.setLineWidth(0.25);
  doc.line(margin, pageHeight - 13, right, pageHeight - 13);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.2);
  doc.setTextColor(...MUTED);
  doc.text(
    `${COMPANY.name}  |  ${COMPANY.location}  |  ${COMPANY.phone}`,
    margin,
    pageHeight - 8,
  );
  doc.text("Dibuat otomatis dari Dashboard Keuangan", right, pageHeight - 8, {
    align: "right",
  });

  return doc;
}

export type SalesReportDocument = {
  blob: Blob;
  fileName: string;
};

function reportFileName({ days, series }: SalesReportOptions): string {
  const endKey = series[series.length - 1]?.date ?? "";
  return `Laporan-Penjualan-Rucola-${days}-Hari-${fileDate(endKey)}.pdf`;
}

export async function createSalesReportDocument(
  options: SalesReportOptions,
): Promise<SalesReportDocument> {
  const logo = await loadLogo();
  const doc = createSalesReportPdf(options, logo);
  return {
    blob: doc.output("blob"),
    fileName: reportFileName(options),
  };
}

export async function downloadSalesReportPdf(options: SalesReportOptions): Promise<void> {
  const { blob, fileName } = await createSalesReportDocument(options);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}