import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin, requireApiUser, apiError } from "@/lib/api";
import { CATEGORIES } from "@/lib/constants";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { user, response } = await requireApiUser();
  if (!user) return response;

  const url = new URL(request.url);
  const includeInactive = url.searchParams.get("all") === "1" && user.role === "ADMIN";

  const products = await prisma.product.findMany({
    where: includeInactive ? {} : { isActive: true },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

  return NextResponse.json({ products });
}

export async function POST(request: Request) {
  const { user, response } = await requireApiAdmin();
  if (!user) return response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("Format permintaan tidak valid.");
  }

  const { name, category, unit, price, image } = (body ?? {}) as {
    name?: unknown;
    category?: unknown;
    unit?: unknown;
    price?: unknown;
    image?: unknown;
  };

  if (typeof name !== "string" || name.trim().length < 2) {
    return apiError("Nama barang minimal 2 karakter.");
  }
  if (typeof category !== "string" || !CATEGORIES.includes(category as (typeof CATEGORIES)[number])) {
    return apiError("Kategori tidak valid.");
  }
  if (typeof unit !== "string" || unit.trim().length === 0) {
    return apiError("Satuan wajib diisi.");
  }
  if (typeof price !== "number" || !Number.isInteger(price) || price < 0) {
    return apiError("Harga harus berupa angka bulat dan tidak negatif.");
  }
  if (image !== undefined && image !== null && typeof image !== "string") {
    return apiError("Gambar tidak valid.");
  }

  const product = await prisma.product.create({
    data: {
      name: name.trim(),
      category,
      unit: unit.trim(),
      price,
      image: image ? String(image).trim() : null,
      isActive: true,
    },
  });

  if (price > 0) {
    await prisma.priceLog.create({
      data: {
        productId: product.id,
        oldPrice: 0,
        newPrice: price,
        changedBy: user.name,
      },
    });
  }

  return NextResponse.json({ product }, { status: 201 });
}
