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
  const { user, response } = await requireApiAdmin();
  if (!user) return response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("Format permintaan tidak valid.");
  }

  const { paymentStatus } = (body ?? {}) as { paymentStatus?: unknown };
  if (
    typeof paymentStatus !== "string" ||
    !PAYMENT_STATUSES.includes(paymentStatus as (typeof PAYMENT_STATUSES)[number])
  ) {
    return apiError("Status pembayaran tidak valid.");
  }

  const existing = await prisma.order.findUnique({ where: { id: params.id } });
  if (!existing) return apiError("Transaksi tidak ditemukan.", 404);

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
