import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin, requireApiUser, apiError } from "@/lib/api";
import { PAYMENT_STATUSES } from "@/lib/constants";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const { user, response } = await requireApiUser();
  if (!user) return response;

  const order = await prisma.order.findUnique({
    where: { id: params.id },
    include: { items: true },
  });

  if (!order) return apiError("Transaksi tidak ditemukan.", 404);
  if (user.role === "CUSTOMER" && order.customerId !== user.id) {
    return apiError("Akses ditolak. Pesanan ini bukan milik Anda.", 403);
  }
  return NextResponse.json({ order });
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const { user, response } = await requireApiUser();
  if (!user) return response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("Format permintaan tidak valid.");
  }

  const input = (body ?? {}) as Record<string, unknown>;
  const action = typeof input.action === "string" ? input.action : "";

  const existing = await prisma.order.findUnique({ where: { id: params.id } });
  if (!existing) return apiError("Transaksi tidak ditemukan.", 404);

  /**
   * Pelanggan mengajukan pembatalan pesanan miliknya sendiri.
   * Status menjadi PENDING dan harus dikonfirmasi Admin.
   */
  if (action === "request-cancel") {
    if (user.role !== "CUSTOMER") {
      return apiError("Akses ditolak. Fitur ini hanya untuk Pelanggan.", 403);
    }
    if (existing.customerId !== user.id) {
      return apiError("Akses ditolak. Pesanan ini bukan milik Anda.", 403);
    }
    if (existing.cancelStatus === "APPROVED") {
      return apiError("Pesanan ini sudah dibatalkan.");
    }
    if (existing.cancelStatus === "PENDING") {
      return apiError(
        "Permintaan pembatalan untuk pesanan ini sudah dikirim dan menunggu konfirmasi Admin."
      );
    }

    const reason = typeof input.reason === "string" ? input.reason.trim() : "";
    if (reason.length < 5) {
      return apiError("Alasan pembatalan wajib diisi (minimal 5 karakter).");
    }
    if (reason.length > 300) {
      return apiError("Alasan pembatalan maksimal 300 karakter.");
    }

    const order = await prisma.order.update({
      where: { id: params.id },
      data: {
        cancelStatus: "PENDING",
        cancelReason: reason,
        cancelRequestedAt: new Date(),
        cancelReviewedAt: null,
        cancelReviewedBy: null,
      },
      include: { items: true },
    });

    return NextResponse.json({ order });
  }

  if (user.role !== "ADMIN") {
    return apiError("Akses ditolak. Fitur ini hanya untuk Admin.", 403);
  }

  /** Admin mengonfirmasi (menyetujui) atau menolak permintaan pembatalan. */
  if (action === "approve-cancel" || action === "reject-cancel") {
    if (existing.cancelStatus !== "PENDING") {
      return apiError("Tidak ada permintaan pembatalan yang menunggu konfirmasi.");
    }
    const approved = action === "approve-cancel";
    const order = await prisma.order.update({
      where: { id: params.id },
      data: {
        cancelStatus: approved ? "APPROVED" : "REJECTED",
        cancelReviewedAt: new Date(),
        cancelReviewedBy: user.name,
      },
      include: { items: true },
    });

    return NextResponse.json({ order });
  }

  /** Perubahan status pembayaran (aksi lama, khusus Admin). */
  const { paymentStatus } = input;
  if (
    typeof paymentStatus !== "string" ||
    !PAYMENT_STATUSES.includes(paymentStatus as (typeof PAYMENT_STATUSES)[number])
  ) {
    return apiError("Status pembayaran tidak valid.");
  }

  if (existing.cancelStatus === "APPROVED") {
    return apiError("Pesanan sudah dibatalkan; status pembayaran tidak dapat diubah.");
  }
  if (existing.cancelStatus === "PENDING") {
    return apiError("Selesaikan permintaan pembatalan terlebih dahulu.");
  }

  const order = await prisma.order.update({
    where: { id: params.id },
    data: { paymentStatus },
    include: { items: true },
  });

  return NextResponse.json({ order });
}

/**
 * Hapus riwayat transaksi — KHUSUS ADMIN.
 * Item pesanan ikut terhapus lewat onDelete: Cascade pada OrderItem.
 */
export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const { user, response } = await requireApiAdmin();
  if (!user) return response;

  const existing = await prisma.order.findUnique({
    where: { id: params.id },
    select: { id: true, invoiceNumber: true },
  });

  if (!existing) return apiError("Transaksi tidak ditemukan.", 404);

  await prisma.order.delete({ where: { id: params.id } });

  return NextResponse.json({ deleted: true, invoiceNumber: existing.invoiceNumber });
}
