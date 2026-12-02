import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiUser, apiError, isNonNegativeInt } from "@/lib/api";
import {
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
} from "@/lib/constants";
import { calculateRegularShipping, findShippingRegion } from "@/lib/shipping";
import { dateKey, startOfDay } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { user, response } = await requireApiUser();
  if (!user) return response;

  const url = new URL(request.url);
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  const status = url.searchParams.get("status");
  const search = url.searchParams.get("search")?.trim();

  const where: Prisma.OrderWhereInput = {};

  // Pelanggan hanya bisa melihat pesanan miliknya sendiri.
  if (user.role === "CUSTOMER") {
    where.customerId = user.id;
  }

  if (from || to) {
    const createdAt: Prisma.DateTimeFilter = {};
    if (from) {
      const start = new Date(`${from}T00:00:00`);
      if (!Number.isNaN(start.getTime())) createdAt.gte = start;
    }
    if (to) {
      const end = new Date(`${to}T23:59:59.999`);
      if (!Number.isNaN(end.getTime())) createdAt.lte = end;
    }
    where.createdAt = createdAt;
  }

  if (status && PAYMENT_STATUSES.includes(status as (typeof PAYMENT_STATUSES)[number])) {
    where.paymentStatus = status;
  }

  if (search) {
    where.OR = [
      { invoiceNumber: { contains: search } },
      { customerName: { contains: search } },
    ];
  }

  const orders = await prisma.order.findMany({
    where,
    include: { items: { orderBy: { id: "asc" } } },
    orderBy: { createdAt: "desc" },
    take: 1000,
  });

  return NextResponse.json({ orders });
}

export async function POST(request: Request) {
  const { user, response } = await requireApiUser();
  if (!user) return response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("Format permintaan tidak valid.");
  }

  const input = (body ?? {}) as Record<string, unknown>;
  const isCustomer = user.role === "CUSTOMER";

  /**
   * Pelanggan memesan untuk dirinya sendiri: nama & alamat diambil dari profil,
   * diskon/ongkir tidak boleh diatur sendiri, dan status selalu BELUM_LUNAS
   * sampai Admin menandainya lunas.
   */
  let customerName = "";
  let customerAddress: string | null = null;

  if (isCustomer) {
    const profile = await prisma.user.findUnique({
      where: { id: user.id },
      select: { name: true, address: true },
    });
    customerName = (profile?.name ?? user.name).trim();
    customerAddress = profile?.address?.trim() || null;
  } else {
    customerName =
      typeof input.customerName === "string" ? input.customerName.trim() : "";
    if (customerName.length < 2) {
      return apiError("Nama pelanggan wajib diisi (minimal 2 karakter).");
    }
    customerAddress =
      typeof input.customerAddress === "string" && input.customerAddress.trim()
        ? input.customerAddress.trim()
        : null;
  }

  const rawShippingRegency =
    typeof input.shippingRegency === "string" ? input.shippingRegency.trim() : "";
  const shippingRegion = rawShippingRegency
    ? findShippingRegion(rawShippingRegency)
    : null;
  if (rawShippingRegency && !shippingRegion) {
    return apiError("Kabupaten/kota tujuan pengiriman tidak valid.");
  }
  if (isCustomer && !shippingRegion) {
    return apiError("Pilih kabupaten/kota tujuan pengiriman.");
  }

  const deliveryDate = new Date(String(input.deliveryDate ?? ""));
  if (Number.isNaN(deliveryDate.getTime())) {
    return apiError("Tanggal kirim tidak valid.");
  }

  const paymentMethod = String(input.paymentMethod ?? "").toUpperCase();
  if (!PAYMENT_METHODS.includes(paymentMethod as (typeof PAYMENT_METHODS)[number])) {
    return apiError("Metode pembayaran tidak valid.");
  }

  const paymentStatus = isCustomer
    ? "BELUM_LUNAS"
    : String(input.paymentStatus ?? "").toUpperCase();
  if (!PAYMENT_STATUSES.includes(paymentStatus as (typeof PAYMENT_STATUSES)[number])) {
    return apiError("Status pembayaran tidak valid.");
  }

  const discount = isCustomer ? 0 : input.discount ?? 0;
  const shippingInput = isCustomer ? 0 : input.shippingCost ?? 0;
  if (!isNonNegativeInt(discount) || !isNonNegativeInt(shippingInput)) {
    return apiError("Diskon dan ongkir harus angka bulat tidak negatif.");
  }

  if (!Array.isArray(input.items) || input.items.length === 0) {
    return apiError("Keranjang masih kosong. Tambahkan minimal satu barang.");
  }

  const quantityByProduct = new Map<string, number>();
  for (const rawItem of input.items) {
    const item = (rawItem ?? {}) as Record<string, unknown>;
    if (typeof item.productId !== "string" || !item.productId) {
      return apiError("Item pesanan tidak valid.");
    }
    if (
      typeof item.quantity !== "number" ||
      !Number.isFinite(item.quantity) ||
      item.quantity <= 0
    ) {
      return apiError("Kuantitas barang harus lebih dari 0.");
    }
    if (item.quantity > 100000) {
      return apiError("Kuantitas barang terlalu besar.");
    }
    quantityByProduct.set(
      item.productId,
      (quantityByProduct.get(item.productId) ?? 0) + item.quantity
    );
  }

  const productIds = Array.from(quantityByProduct.keys());
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, isActive: true },
  });

  if (products.length !== productIds.length) {
    return apiError("Salah satu barang tidak ditemukan atau sudah tidak aktif.");
  }

  const items = products.map((product) => {
    if (product.price <= 0) {
      throw new Error(`Harga "${product.name}" belum diset.`);
    }
    const quantity = quantityByProduct.get(product.id) ?? 0;
    return {
      productId: product.id,
      productName: product.name,
      unit: product.unit,
      price: product.price,
      quantity,
      subtotal: Math.round(product.price * quantity),
    };
  });

  const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
  if (discount > subtotal) {
    return apiError("Diskon tidak boleh melebihi subtotal belanja.");
  }

  // Pelanggan tidak boleh menentukan ongkir sendiri: hitung dari zona tujuan.
  const shippingCost = isCustomer
    ? calculateRegularShipping(shippingRegion, subtotal)
    : shippingInput;
  const totalAmount = subtotal - discount + shippingCost;

  const now = new Date();
  const prefix = `INV-RCL-${dateKey(now)}`;
  const dayStart = startOfDay(now);
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
  const existingCount = await prisma.order.count({
    where: { createdAt: { gte: dayStart, lt: dayEnd } },
  });

  let sequence = existingCount + 1;
  let lastError: unknown = null;

  for (let attempt = 0; attempt < 8; attempt++) {
    const invoiceNumber = `${prefix}-${String(sequence).padStart(3, "0")}`;
    try {
      const order = await prisma.order.create({
        data: {
          invoiceNumber,
          customerName,
          customerAddress,
          shippingRegency: shippingRegion?.name ?? null,
          deliveryDate,
          paymentMethod,
          paymentStatus,
          discount,
          shippingCost,
          totalAmount,
          createdBy: user.name,
          customerId: isCustomer ? user.id : null,
          items: { create: items },
        },
        include: { items: true },
      });

      return NextResponse.json({ order }, { status: 201 });
    } catch (error) {
      lastError = error;
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        sequence += 1;
        continue;
      }
      throw error;
    }
  }

  console.error("Gagal membuat nomor invoice unik", lastError);
  return apiError("Gagal membuat nomor invoice. Silakan coba lagi.", 500);
}
