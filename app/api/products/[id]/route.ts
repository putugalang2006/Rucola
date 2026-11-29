import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin, apiError } from "@/lib/api";
import { CATEGORIES } from "@/lib/constants";

export const dynamic = "force-dynamic";

type ProductUpdate = {
  name?: string;
  category?: string;
  unit?: string;
  price?: number;
  image?: string | null;
  isActive?: boolean;
};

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

  const input = (body ?? {}) as Record<string, unknown>;
  const update: ProductUpdate = {};

  if (input.name !== undefined) {
    if (typeof input.name !== "string" || input.name.trim().length < 2) {
      return apiError("Nama barang minimal 2 karakter.");
    }
    update.name = input.name.trim();
  }

  if (input.category !== undefined) {
    if (
      typeof input.category !== "string" ||
      !CATEGORIES.includes(input.category as (typeof CATEGORIES)[number])
    ) {
      return apiError("Kategori tidak valid.");
    }
    update.category = input.category;
  }

  if (input.unit !== undefined) {
    if (typeof input.unit !== "string" || input.unit.trim().length === 0) {
      return apiError("Satuan wajib diisi.");
    }
    update.unit = input.unit.trim();
  }

  if (input.price !== undefined) {
    if (
      typeof input.price !== "number" ||
      !Number.isInteger(input.price) ||
      input.price < 0
    ) {
      return apiError("Harga harus berupa angka bulat dan tidak negatif.");
    }
    update.price = input.price;
  }

  if (input.image !== undefined) {
    if (input.image !== null && typeof input.image !== "string") {
      return apiError("Gambar tidak valid.");
    }
    update.image = input.image ? input.image.trim() : null;
  }

  if (input.isActive !== undefined) {
    if (typeof input.isActive !== "boolean") {
      return apiError("Status aktif tidak valid.");
    }
    update.isActive = input.isActive;
  }

  if (Object.keys(update).length === 0) {
    return apiError("Tidak ada data yang diubah.");
  }

  const existing = await prisma.product.findUnique({ where: { id: params.id } });
  if (!existing) return apiError("Barang tidak ditemukan.", 404);

  const priceChanged =
    update.price !== undefined && update.price !== existing.price;

  const product = await prisma.$transaction(async (tx) => {
    const updated = await tx.product.update({
      where: { id: existing.id },
      data: update,
    });

    if (priceChanged) {
      await tx.priceLog.create({
        data: {
          productId: existing.id,
          oldPrice: existing.price,
          newPrice: updated.price,
          changedBy: user.name,
        },
      });
    }

    return updated;
  });

  return NextResponse.json({ product });
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const { user, response } = await requireApiAdmin();
  if (!user) return response;

  const existing = await prisma.product.findUnique({ where: { id: params.id } });
  if (!existing) return apiError("Barang tidak ditemukan.", 404);

  if (!existing.isActive) {
    return apiError("Barang sudah tidak aktif.", 409);
  }

  const product = await prisma.product.update({
    where: { id: existing.id },
    data: { isActive: false },
  });

  return NextResponse.json({
    product,
    message: "Barang dinonaktifkan dari katalog. Riwayat transaksi tetap tersimpan.",
  });
}
