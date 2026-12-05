import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { COMPANY, PAYMENT_METHOD_LABEL } from "./constants";
import { formatDate, formatQty, formatRupiah } from "./utils";

export type InvoiceItem = {
  productName: string;
  unit: string;
  price: number;
  quantity: number;
  subtotal: number;
};

export type InvoiceOrder = {
  invoiceNumber: string;
  customerName: string;
  customerAddress?: string | null;
  shippingRegency?: string | null;
  deliveryDate: string | Date;
  paymentMethod: string;
  paymentStatus: string;
  cancelStatus?: string | null;
  discount: number;
  shippingCost: number;
  totalAmount: number;
  createdBy: string;
  createdAt: string | Date;
  items: InvoiceItem[];
};

/* ------------------------------------------------------------------ *
 * Palet cetak — kertas tetap putih, aksen forest emerald RUCOLA.
 * ------------------------------------------------------------------ */
const INK: [number, number, number] = [18, 33, 27];
const MUTED: [number, number, number] = [99, 121, 109];
const EMERALD_DEEP: [number, number, number] = [15, 46, 35];
const EMERALD: [number, number, number] = [30, 91, 69];
const EMERALD_SOFT: [number, number, number] = [46, 139, 87];
const IVORY: [number, number, number] = [243, 247, 244];
const TINT: [number, number, number] = [246, 249, 247];
const LINE: [number, number, number] = [222, 234, 226];

/** Logo nota: emblem ivory di atas bidang EMERALD_DEEP (siap cetak). */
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

/* ------------------------------------------------------------------ *
 * Terbilang (jumlah uang dalam kata) — sentuhan nota resmi.
 * ------------------------------------------------------------------ */
const ANGKA = [
  "",
  "Satu",
  "Dua",
  "Tiga",
  "Empat",
  "Lima",
  "Enam",
  "Tujuh",
  "Delapan",
  "Sembilan",
  "Sepuluh",
  "Sebelas",
];

function terbilang(value: number): string {
  const n = Math.floor(Math.abs(value));

  if (n < 12) return ANGKA[n];
  if (n < 20) return `${terbilang(n - 10)} Belas`;
  if (n < 100) {
    const sisa = n % 10;
    return `${terbilang(Math.floor(n / 10))} Puluh${sisa ? ` ${terbilang(sisa)}` : ""}`;
  }
  if (n < 200) return `Seratus${n % 100 ? ` ${terbilang(n % 100)}` : ""}`;
  if (n < 1000) {
    const sisa = n % 100;
    return `${terbilang(Math.floor(n / 100))} Ratus${sisa ? ` ${terbilang(sisa)}` : ""}`;
  }
  if (n < 2000) return `Seribu${n % 1000 ? ` ${terbilang(n % 1000)}` : ""}`;
  if (n < 1_000_000) {
    const sisa = n % 1000;
    return `${terbilang(Math.floor(n / 1000))} Ribu${sisa ? ` ${terbilang(sisa)}` : ""}`;
  }
  if (n < 1_000_000_000) {
    const sisa = n % 1_000_000;
    return `${terbilang(Math.floor(n / 1_000_000))} Juta${sisa ? ` ${terbilang(sisa)}` : ""}`;
  }
  const sisa = n % 1_000_000_000;
  return `${terbilang(Math.floor(n / 1_000_000_000))} Miliar${sisa ? ` ${terbilang(sisa)}` : ""}`;
}

function clip(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export function createInvoicePdf(order: InvoiceOrder, logo?: string | null): jsPDF {
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const right = pageWidth - margin;
  const contentW = pageWidth - margin * 2;

  const subtotal = order.items.reduce((sum, item) => sum + item.subtotal, 0);
  const isPaid = order.paymentStatus === "LUNAS";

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

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.2);
    doc.setTextColor(...IVORY);
    doc.text(order.invoiceNumber, right, 10.5, { align: "right" });
    doc.setTextColor(199, 220, 208);
    doc.setFontSize(6.4);
    doc.text("Lanjutan nota", right, 15, { align: "right" });
  };

  /* ---------------- Watermark halus (hlm. 1) ---------------- */
  doc.saveGraphicsState();
  doc.setFont("times", "bold");
  doc.setFontSize(66);
  doc.setTextColor(247, 250, 248);
  doc.text("RUCOLA", pageWidth / 2, 205, { align: "center", angle: 32 });
  doc.restoreGraphicsState();

  /* ---------------- Header emerald ---------------- */
  doc.setFillColor(...EMERALD_DEEP);
  doc.rect(0, 0, pageWidth, 46, "F");
  doc.setFillColor(...EMERALD_SOFT);
  doc.rect(0, 46, pageWidth, 0.7, "F");

  const logoBox = 26;
  if (logo) {
    doc.addImage(logo, "PNG", margin, 10, logoBox, logoBox, undefined, "FAST");
  } else {
    doc.setFillColor(...EMERALD);
    doc.roundedRect(margin, 10, logoBox, logoBox, 3, 3, "F");
    doc.setFont("times", "bold");
    doc.setFontSize(22);
    doc.setTextColor(...IVORY);
    doc.text("R", margin + logoBox / 2, 27.6, { align: "center" });
  }

  doc.setFont("times", "bold");
  doc.setFontSize(23);
  doc.setTextColor(...IVORY);
  doc.text("RUCOLA", margin + 31, 22, { charSpace: 1.4 });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.6);
  doc.setTextColor(169, 203, 184);
  doc.text("FOOD SUPLIER", margin + 31.5, 28.2, { charSpace: 2.6 });

  doc.setDrawColor(...EMERALD_SOFT);
  doc.setLineWidth(0.35);
  doc.line(margin + 31.5, 31.2, margin + 62, 31.2);

  // Blok kanan: identitas nota
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.8);
  doc.setTextColor(169, 203, 184);
  doc.text("NOTA PENJUALAN", right, 16, { align: "right" });

  doc.setFont("times", "bold");
  doc.setFontSize(14);
  doc.setTextColor(...IVORY);
  doc.text(order.invoiceNumber, right, 23, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.setTextColor(199, 220, 208);
  doc.text(formatDate(order.createdAt), right, 28, { align: "right" });

  // Pill status pesanan/pembayaran
  const isCancelled = order.cancelStatus === "APPROVED";
  const statusLabel = isCancelled ? "DIBATALKAN" : isPaid ? "LUNAS" : "BELUM LUNAS";
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.4);
  const pillW = doc.getTextWidth(statusLabel) + 10;
  const pillH = 6.4;
  const pillX = right - pillW;
  const pillY = 32.4;

  if (isCancelled) {
    doc.setFillColor(158, 52, 52);
    doc.roundedRect(pillX, pillY, pillW, pillH, pillH / 2, pillH / 2, "F");
    doc.setTextColor(...IVORY);
  } else if (isPaid) {
    doc.setFillColor(...EMERALD_SOFT);
    doc.roundedRect(pillX, pillY, pillW, pillH, pillH / 2, pillH / 2, "F");
    doc.setTextColor(...IVORY);
  } else {
    doc.setDrawColor(199, 220, 208);
    doc.setLineWidth(0.3);
    doc.roundedRect(pillX, pillY, pillW, pillH, pillH / 2, pillH / 2, "S");
    doc.setTextColor(233, 237, 233);
  }
  doc.text(statusLabel, pillX + pillW / 2, pillY + pillH / 2 + 0.85, { align: "center" });

  /* ---------------- Kartu informasi ---------------- */
  // Kiri: pelanggan
  doc.setFillColor(...TINT);
  doc.setDrawColor(...LINE);
  doc.setLineWidth(0.25);
  doc.roundedRect(margin, 54, 104, 32, 2.5, 2.5, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.2);
  doc.setTextColor(...MUTED);
  doc.text("DITUJUKAN KEPADA", margin + 5, 60.5, { charSpace: 1.5 });

  doc.setFont("times", "bold");
  doc.setFontSize(11.5);
  doc.setTextColor(...INK);
  const nameLines = doc.splitTextToSize(order.customerName, 92).slice(0, 2);
  doc.text(nameLines, margin + 5, 67);

  if (order.customerAddress) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.4);
    doc.setTextColor(...MUTED);
    const addressLines = doc.splitTextToSize(order.customerAddress, 92).slice(0, 2);
    doc.text(addressLines, margin + 5, 67 + nameLines.length * 4.2 + 2.4);
  }

  // Kanan: detail pesanan
  const infoX = 123;
  const infoW = 72;
  doc.setFillColor(...TINT);
  doc.setDrawColor(...LINE);
  doc.roundedRect(infoX, 54, infoW, 32, 2.5, 2.5, "FD");

  const infoRows: Array<[string, string]> = [
    ["TANGGAL KIRIM", formatDate(order.deliveryDate)],
    ["METODE BAYAR", PAYMENT_METHOD_LABEL[order.paymentMethod] ?? order.paymentMethod],
    ["DIBUAT OLEH", order.createdBy],
  ];
  if (order.shippingRegency) {
    infoRows.push(["TUJUAN", order.shippingRegency]);
  }

  let infoY = 61;
  for (const [label, value] of infoRows) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6);
    doc.setTextColor(...MUTED);
    doc.text(label, infoX + 5, infoY, { charSpace: 1 });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.8);
    doc.setTextColor(...INK);
    doc.text(clip(value, 20), infoX + infoW - 5, infoY, { align: "right" });

    infoY += 6.6;
  }

  /* ---------------- Tabel item ---------------- */
  autoTable(doc, {
    startY: 94,
    margin: { left: margin, right: margin, top: 36 },
    head: [["NO", "ITEM", "QTY", "SATUAN", "HARGA", "SUBTOTAL"]],
    body: order.items.map((item, index) => [
      String(index + 1).padStart(2, "0"),
      item.productName,
      formatQty(item.quantity),
      item.unit,
      formatRupiah(item.price),
      formatRupiah(item.subtotal),
    ]),
    styles: {
      font: "helvetica",
      fontSize: 8.2,
      cellPadding: { top: 2.7, bottom: 2.7, left: 2.6, right: 2.6 },
      textColor: INK,
      lineColor: [234, 242, 237],
      lineWidth: 0.1,
      valign: "middle",
    },
    headStyles: {
      fillColor: EMERALD_DEEP,
      textColor: [220, 235, 226],
      fontStyle: "bold",
      fontSize: 7.2,
      cellPadding: { top: 3.2, bottom: 3.2, left: 2.6, right: 2.6 },
    },
    alternateRowStyles: {
      fillColor: [250, 252, 250],
    },
    columnStyles: {
      0: { cellWidth: 12, halign: "center" },
      1: { cellWidth: "auto" },
      2: { cellWidth: 14, halign: "right" },
      3: { cellWidth: 17, halign: "center" },
      4: { cellWidth: 28, halign: "right" },
      5: { cellWidth: 30, halign: "right" },
    },
    didDrawPage: (data) => {
      if (data.pageNumber > 1) drawContinuationHeader();
    },
  });

  type AutoTableDoc = jsPDF & { lastAutoTable?: { finalY: number } };
  let y = ((doc as AutoTableDoc).lastAutoTable?.finalY ?? 94) + 8;

  const summaryRows: Array<[string, string]> = [["Subtotal", formatRupiah(subtotal)]];
  if (order.discount > 0) summaryRows.push(["Diskon", `- ${formatRupiah(order.discount)}`]);
  if (order.shippingCost > 0) summaryRows.push(["Ongkir", formatRupiah(order.shippingCost)]);

  const totalsW = 78;
  const totalsX = right - totalsW;
  const rowH = 6.2;
  const pad = 6;
  const gtH = 12;
  const cardH = pad + summaryRows.length * rowH + 17;

  if (y + cardH > pageHeight - 58) {
    doc.addPage();
    drawContinuationHeader();
    y = 32;
  }

  /* ---------------- Ringkasan pembayaran ---------------- */
  const cardTop = y;
  doc.setDrawColor(...LINE);
  doc.setLineWidth(0.25);
  doc.roundedRect(totalsX, cardTop, totalsW, cardH, 2.5, 2.5, "S");

  let rowY = cardTop + pad + 2.6;
  for (const [label, value] of summaryRows) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text(label, totalsX + pad, rowY);

    doc.setFont("helvetica", "bold");
    doc.setTextColor(...INK);
    doc.text(value, totalsX + totalsW - pad, rowY, { align: "right" });

    rowY += rowH;
  }

  const gtTop = cardTop + pad + summaryRows.length * rowH + 1;
  doc.setDrawColor(...LINE);
  doc.line(totalsX + pad, gtTop - 1.6, totalsX + totalsW - pad, gtTop - 1.6);

  doc.setFillColor(...EMERALD_DEEP);
  doc.roundedRect(totalsX + 3, gtTop + 1, totalsW - 6, gtH, 2, 2, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.6);
  doc.setTextColor(169, 203, 184);
  doc.text("GRAND TOTAL", totalsX + 7, gtTop + 8.6, { charSpace: 1.2 });

  doc.setFont("times", "bold");
  doc.setFontSize(12);
  doc.setTextColor(...IVORY);
  doc.text(formatRupiah(order.totalAmount), totalsX + totalsW - 7, gtTop + 9, {
    align: "right",
  });

  /* ---------------- Terbilang & catatan ---------------- */
  const leftW = totalsX - margin - 6;
  let leftY = cardTop + 3;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.2);
  doc.setTextColor(...MUTED);
  doc.text("TERBILANG", margin, leftY, { charSpace: 1.5 });

  doc.setFont("helvetica", "italic");
  doc.setFontSize(8);
  doc.setTextColor(...INK);
  const words = doc
    .splitTextToSize(`${terbilang(order.totalAmount)} Rupiah`, leftW)
    .slice(0, 3);
  doc.text(words, margin, leftY + 5.6);
  leftY += 5.6 + words.length * 4;

  const paymentNote =
    order.paymentMethod === "CASH"
      ? "Tunai (cash) — diterima saat serah terima barang."
      : order.paymentMethod === "TRANSFER"
        ? "Transfer bank — mohon cantumkan nomor nota pada berita transfer."
        : "Tempo — pelunasan sesuai kesepakatan jatuh tempo.";

  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.2);
  doc.setTextColor(...MUTED);
  doc.text("CATATAN PEMBAYARAN", margin, leftY + 6.5, { charSpace: 1.5 });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.4);
  doc.setTextColor(...MUTED);
  doc.text(doc.splitTextToSize(paymentNote, leftW).slice(0, 2), margin, leftY + 10.5);

  /* ---------------- Tanda tangan ---------------- */
  let sigY = Math.max(cardTop + cardH + 14, leftY + 22);

  if (sigY > pageHeight - 52) {
    doc.addPage();
    drawContinuationHeader();
    sigY = 40;
  }

  const colW = 62;
  const leftSig = margin + 8;
  const rightSig = right - colW - 8;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.4);
  doc.setTextColor(...MUTED);
  doc.text("Penerima,", leftSig, sigY);
  doc.text("Hormat kami,", rightSig, sigY);

  doc.setDrawColor(...LINE);
  doc.setLineWidth(0.25);
  doc.setLineDashPattern([1, 1], 0);
  doc.line(leftSig, sigY + 18, leftSig + colW, sigY + 18);
  doc.line(rightSig, sigY + 18, rightSig + colW, sigY + 18);
  doc.setLineDashPattern([], 0);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.6);
  doc.setTextColor(...INK);
  doc.text("( ........................ )", leftSig + colW / 2, sigY + 23.4, {
    align: "center",
  });
  doc.text(order.createdBy, rightSig + colW / 2, sigY + 23.4, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.4);
  doc.setTextColor(...MUTED);
  doc.text(COMPANY.name, rightSig + colW / 2, sigY + 27.4, { align: "center" });

  /* ---------------- Footer semua halaman ---------------- */
  const pageCount = doc.getNumberOfPages();
  for (let pageIndex = 1; pageIndex <= pageCount; pageIndex++) {
    doc.setPage(pageIndex);

    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.25);
    doc.line(margin, pageHeight - 16, right, pageHeight - 16);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.4);
    doc.setTextColor(140, 160, 151);
    doc.text(
      `${COMPANY.name}  •  ${COMPANY.location}  •  ${COMPANY.phone}  •  ${COMPANY.email}`,
      margin,
      pageHeight - 11
    );
    doc.text(`Hal. ${pageIndex} / ${pageCount}`, right, pageHeight - 11, {
      align: "right",
    });

    doc.setFont("helvetica", "italic");
    doc.setFontSize(6.2);
    doc.text("Terima kasih atas kepercayaan Anda.", pageWidth / 2, pageHeight - 6.6, {
      align: "center",
    });
  }

  return doc;
}

export type InvoicePdfDocument = {
  blob: Blob;
  fileName: string;
};

export async function createInvoicePdfDocument(
  order: InvoiceOrder,
): Promise<InvoicePdfDocument> {
  const logo = await loadLogo();
  const doc = createInvoicePdf(order, logo);
  return {
    blob: doc.output("blob"),
    fileName: `${order.invoiceNumber}.pdf`,
  };
}

export async function downloadInvoicePdf(order: InvoiceOrder): Promise<void> {
  const { blob, fileName } = await createInvoicePdfDocument(order);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildWhatsAppUrl(order: InvoiceOrder): string {
  const lines = order.items.map(
    (item) =>
      `- ${item.productName}\n  ${formatQty(item.quantity)} ${item.unit} x ${formatRupiah(
        item.price
      )} = ${formatRupiah(item.subtotal)}`
  );

  const cancelLabel =
    order.cancelStatus === "APPROVED" ? "Dibatalkan" : order.cancelStatus === "PENDING" ? "Menunggu Konfirmasi" : null;
  const paymentLabel = order.paymentStatus === "LUNAS" ? "Lunas" : "Belum Lunas";

  const message = [
    `*${COMPANY.name}*`,
    `${COMPANY.location} | Telp: ${COMPANY.phone}`,
    "",
    `Nota: ${order.invoiceNumber}`,
    `Pelanggan: ${order.customerName}`,
    ...(order.shippingRegency ? [`Tujuan: ${order.shippingRegency}`] : []),
    `Tanggal kirim: ${formatDate(order.deliveryDate)}`,
    `Pembayaran: ${order.paymentMethod} (${paymentLabel})`,
    ...(cancelLabel ? [`Status pesanan: ${cancelLabel}`] : []),
    "",
    "*Rincian Pesanan*",
    ...lines,
    "",
    `Diskon: ${formatRupiah(order.discount)}`,
    `Ongkir: ${formatRupiah(order.shippingCost)}`,
    `*TOTAL TAGIHAN: ${formatRupiah(order.totalAmount)}*`,
    "",
    "Terima kasih.",
  ].join("\n");

  return `https://wa.me/${COMPANY.phoneIntl}?text=${encodeURIComponent(message)}`;
}
