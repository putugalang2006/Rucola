import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

type SeedProduct = {
  name: string;
  unit: string;
  price: number;
  category: string;
  image: string;
};

const products: SeedProduct[] = [
  { name: "Bawang putih kupas", unit: "Kg", price: 40000, category: "Sayur & Bumbu", image: "/katalog/bawang-putih-kupas.jpg" },
  { name: "Bawang merah kupas", unit: "Kg", price: 45000, category: "Sayur & Bumbu", image: "/katalog/bawang-merah-kupas.jpg" },
  { name: "Bawang putih utuh", unit: "Kg", price: 35000, category: "Sayur & Bumbu", image: "/katalog/bawang-putih-utuh.jpg" },
  { name: "Bawang merah utuh", unit: "Kg", price: 30000, category: "Sayur & Bumbu", image: "/katalog/bawang-merah-utuh.jpg" },
  { name: "Bombai / white onion", unit: "Kg", price: 30000, category: "Sayur & Bumbu", image: "/katalog/bombai-white-onion.jpg" },
  { name: "Bombai merah / red onion", unit: "Kg", price: 80000, category: "Sayur & Bumbu", image: "/katalog/bombai-merah-red-onion.jpg" },
  { name: "Sawi putih", unit: "Kg", price: 30000, category: "Sayur & Bumbu", image: "/katalog/sawi-putih.jpg" },
  { name: "Sayur ijo", unit: "Kg", price: 25000, category: "Sayur & Bumbu", image: "/katalog/sayur-ijo.jpg" },
  { name: "Cabe rawit", unit: "Kg", price: 75000, category: "Sayur & Bumbu", image: "/katalog/cabe-rawit.jpg" },
  { name: "Cabe merah besar", unit: "Kg", price: 45000, category: "Sayur & Bumbu", image: "/katalog/cabe-merah-besar.jpg" },
  { name: "Cabe kriting", unit: "Kg", price: 70000, category: "Sayur & Bumbu", image: "/katalog/cabe-kriting.jpg" },
  { name: "Cabe ijo kecil / acar", unit: "Kg", price: 55000, category: "Sayur & Bumbu", image: "/katalog/cabe-ijo-kecil-acar.jpg" },
  { name: "Cabe ijo besar", unit: "Kg", price: 55000, category: "Sayur & Bumbu", image: "/katalog/cabe-ijo-besar.jpg" },
  { name: "Daun bawang / spring onion", unit: "Kg", price: 70000, category: "Sayur & Bumbu", image: "/katalog/daun-bawang-spring-onion.jpg" },
  { name: "Leek", unit: "Kg", price: 55000, category: "Sayur & Bumbu", image: "/katalog/leek.jpg" },
  { name: "Prebali", unit: "Kg", price: 65000, category: "Sayur & Bumbu", image: "/katalog/prebali.jpg" },
  { name: "Jamur kancing", unit: "Kg", price: 53000, category: "Sayur & Bumbu", image: "/katalog/jamur-kancing.jpg" },
  { name: "Jamur tiram", unit: "Kg", price: 40000, category: "Sayur & Bumbu", image: "/katalog/jamur-tiram.jpg" },
  { name: "Kol putih", unit: "Kg", price: 18000, category: "Sayur & Bumbu", image: "/katalog/kol-putih.jpg" },
  { name: "Kol ungu", unit: "Kg", price: 40000, category: "Sayur & Bumbu", image: "/katalog/kol-ungu.jpg" },
  { name: "Kacang panjang", unit: "Kg", price: 23000, category: "Sayur & Bumbu", image: "/katalog/kacang-panjang.jpg" },
  { name: "Tomat merah", unit: "Kg", price: 20000, category: "Sayur & Bumbu", image: "/katalog/tomat-merah.jpg" },
  { name: "Tomat cerry", unit: "Kg", price: 35000, category: "Sayur & Bumbu", image: "/katalog/tomat-cerry.jpg" },
  { name: "Wortel besar", unit: "Kg", price: 32000, category: "Sayur & Bumbu", image: "/katalog/wortel-besar.jpg" },
  { name: "Bayam", unit: "Kg", price: 17000, category: "Sayur & Bumbu", image: "/katalog/bayam.jpg" },
  { name: "Buncis", unit: "Kg", price: 42000, category: "Sayur & Bumbu", image: "/katalog/buncis.jpg" },
  { name: "Lime / jeruk nipis", unit: "Kg", price: 35000, category: "Sayur & Bumbu", image: "/katalog/lime-jeruk-nipis.jpg" },
  { name: "Lemo", unit: "Kg", price: 45000, category: "Sayur & Bumbu", image: "/katalog/lemo.jpg" },
  { name: "Timun", unit: "Kg", price: 20000, category: "Sayur & Bumbu", image: "/katalog/timun.jpg" },
  { name: "Jahe", unit: "Kg", price: 30000, category: "Sayur & Bumbu", image: "/katalog/jahe.jpg" },
  { name: "Kunyit", unit: "Kg", price: 18000, category: "Sayur & Bumbu", image: "/katalog/kunyit.jpg" },
  { name: "Kencur", unit: "Kg", price: 55000, category: "Sayur & Bumbu", image: "/katalog/kencur.jpg" },
  { name: "Lengkuas", unit: "Kg", price: 18000, category: "Sayur & Bumbu", image: "/katalog/lengkuas.jpg" },
  { name: "Serai / sereh / lemongrass", unit: "Kg", price: 30000, category: "Sayur & Bumbu", image: "/katalog/serai-sereh-lemongrass.jpg" },
  { name: "Toge", unit: "Kg", price: 15000, category: "Sayur & Bumbu", image: "/katalog/toge.jpg" },
  { name: "Daun salam", unit: "Ikat", price: 5000, category: "Sayur & Bumbu", image: "/katalog/daun-salam.jpg" },
  { name: "Daun jeruk", unit: "Kg", price: 65000, category: "Sayur & Bumbu", image: "/katalog/daun-jeruk.jpg" },
  { name: "Baby pokcoy", unit: "Kg", price: 25000, category: "Sayur & Bumbu", image: "/katalog/baby-pokcoy.jpg" },
  { name: "Kentang", unit: "Kg", price: 27000, category: "Sayur & Bumbu", image: "/katalog/kentang.jpg" },
  { name: "Seledri", unit: "Kg", price: 45000, category: "Sayur & Bumbu", image: "/katalog/seledri.jpg" },
  { name: "Terong ungu", unit: "Kg", price: 15000, category: "Sayur & Bumbu", image: "/katalog/terong-ungu.jpg" },
  { name: "Paprika merah", unit: "Kg", price: 40000, category: "Sayur & Bumbu", image: "/katalog/paprika-merah.jpg" },
  { name: "Paprika ijo", unit: "Kg", price: 45000, category: "Sayur & Bumbu", image: "/katalog/paprika-ijo.jpg" },
  { name: "Paprika kuning", unit: "Kg", price: 50000, category: "Sayur & Bumbu", image: "/katalog/paprika-kuning.jpg" },
  { name: "Beetroot", unit: "Kg", price: 45000, category: "Sayur & Bumbu", image: "/katalog/beetroot.jpg" },
  { name: "Spinach", unit: "Kg", price: 95000, category: "Sayur & Bumbu", image: "/katalog/spinach.jpg" },
  { name: "Kailan", unit: "Kg", price: 90000, category: "Sayur & Bumbu", image: "/katalog/kailan.jpg" },
  { name: "Zukini", unit: "Kg", price: 75000, category: "Sayur & Bumbu", image: "/katalog/zukini.jpg" },
  { name: "Red radish", unit: "Kg", price: 80000, category: "Sayur & Bumbu", image: "/katalog/red-radish.jpg" },
  { name: "Edamame fresh", unit: "Kg", price: 30000, category: "Sayur & Bumbu", image: "/katalog/edamame-fresh.jpg" },
  { name: "Edamame frozen", unit: "Kg", price: 33000, category: "Sayur & Bumbu", image: "/katalog/edamame-frozen.jpg" },
  { name: "Sawi hijau / caisim", unit: "Kg", price: 0, category: "Sayur & Bumbu", image: "/katalog/sawi-hijau-caisim.jpg" },
  { name: "Selada keriting", unit: "Kg", price: 75000, category: "Herbs & Salad", image: "/katalog/selada-keriting.jpg" },
  { name: "Selada bulat / iceberg", unit: "Kg", price: 50000, category: "Herbs & Salad", image: "/katalog/selada-bulat-iceberg.jpg" },
  { name: "Romana", unit: "Kg", price: 45000, category: "Herbs & Salad", image: "/katalog/romana.jpg" },
  { name: "Arugula / rukola", unit: "Kg", price: 65000, category: "Herbs & Salad", image: "/katalog/arugula-rukola.jpg" },
  { name: "Lolo", unit: "Kg", price: 90000, category: "Herbs & Salad", image: "/katalog/lolo.jpg" },
  { name: "Basil", unit: "Kg", price: 75000, category: "Herbs & Salad", image: "/katalog/basil.jpg" },
  { name: "Mint", unit: "Kg", price: 130000, category: "Herbs & Salad", image: "/katalog/mint.jpg" },
  { name: "Coriander", unit: "Kg", price: 70000, category: "Herbs & Salad", image: "/katalog/coriander.jpg" },
  { name: "Parsley", unit: "Kg", price: 55000, category: "Herbs & Salad", image: "/katalog/parsley.jpg" },
  { name: "Dill", unit: "Kg", price: 260000, category: "Herbs & Salad", image: "/katalog/dill.jpg" },
  { name: "Telur", unit: "Krat", price: 57000, category: "Protein & Olahan", image: "/katalog/telur.jpg" },
  { name: "Dada ayam / chicken breast", unit: "Kg", price: 0, category: "Protein & Olahan", image: "/katalog/dada-ayam-chicken-breast.jpg" },
  { name: "Tempe besar", unit: "Pcs", price: 7000, category: "Protein & Olahan", image: "/katalog/tempe-besar.jpg" },
  { name: "Tempe kecil", unit: "Pcs", price: 2000, category: "Protein & Olahan", image: "/katalog/tempe-kecil.jpg" },
  { name: "Tahu", unit: "Pcs", price: 7000, category: "Protein & Olahan", image: "/katalog/tahu.jpg" },
  { name: "Buah naga", unit: "Kg", price: 30000, category: "Buah", image: "/katalog/buah-naga.jpg" },
  { name: "Sunkist", unit: "Kg", price: 50000, category: "Buah", image: "/katalog/sunkist.jpg" },
  { name: "Apel fuji", unit: "Kg", price: 50000, category: "Buah", image: "/katalog/apel-fuji.jpg" },
  { name: "Apel hijau GS", unit: "Kg", price: 60000, category: "Buah", image: "/katalog/apel-hijau-gs.jpg" },
  { name: "Pisang ijo", unit: "Kg", price: 20000, category: "Buah", image: "/katalog/pisang-ijo.jpg" },
  { name: "Pisang kepok", unit: "Kg", price: 18000, category: "Buah", image: "/katalog/pisang-kepok.jpg" },
  { name: "Semangka", unit: "Kg", price: 15000, category: "Buah", image: "/katalog/semangka.jpg" },
  { name: "Pepaya", unit: "Kg", price: 18000, category: "Buah", image: "/katalog/pepaya.jpg" },
  { name: "Mangga", unit: "Kg", price: 25000, category: "Buah", image: "/katalog/mangga.jpg" },
  { name: "Jeruk lumajang", unit: "Kg", price: 27000, category: "Buah", image: "/katalog/jeruk-lumajang.jpg" },
  { name: "Nanas", unit: "Pcs", price: 12000, category: "Buah", image: "/katalog/nanas.jpg" },
  { name: "Lemon", unit: "Kg", price: 55000, category: "Buah", image: "/katalog/lemon.jpg" },
  { name: "Avocado", unit: "Kg", price: 43000, category: "Buah", image: "/katalog/avocado.jpg" },
  { name: "Pir hijau", unit: "Kg", price: 50000, category: "Buah", image: "/katalog/pir-hijau.jpg" },
  { name: "Coconut fresh", unit: "Pcs", price: 16000, category: "Buah", image: "/katalog/coconut-fresh.jpg" },
  { name: "Kelapa parut", unit: "Kg", price: 30000, category: "Buah", image: "/katalog/kelapa-parut.jpg" },
  { name: "Markisa manis", unit: "Kg", price: 110000, category: "Buah", image: "/katalog/markisa-manis.jpg" },
  { name: "Markisa asam", unit: "Kg", price: 95000, category: "Buah", image: "/katalog/markisa-asam.jpg" },
  { name: "Strawberry", unit: "Kg", price: 95000, category: "Buah", image: "/katalog/strawberry.jpg" },
  { name: "Kurma tanpa biji", unit: "Kg", price: 55000, category: "Buah", image: "/katalog/kurma-tanpa-biji.jpg" },
  { name: "Salak gula", unit: "Kg", price: 0, category: "Buah", image: "/katalog/salak-gula.jpg" },
  { name: "Manggis", unit: "Kg", price: 0, category: "Buah", image: "/katalog/manggis.jpg" },
  { name: "Terigu", unit: "Kg", price: 16000, category: "Sembako & Bahan Kering", image: "/katalog/terigu.jpg" },
  { name: "Tepung cakra", unit: "Kg", price: 17000, category: "Sembako & Bahan Kering", image: "/katalog/tepung-cakra.jpg" },
  { name: "Tepung beras", unit: "Kg", price: 23000, category: "Sembako & Bahan Kering", image: "/katalog/tepung-beras.jpg" },
  { name: "Tepung tapioka", unit: "Bks", price: 12000, category: "Sembako & Bahan Kering", image: "/katalog/tepung-tapioka.jpg" },
  { name: "Tepung maizena (A)", unit: "Pcs", price: 28000, category: "Sembako & Bahan Kering", image: "/katalog/tepung-maizena-a.jpg" },
  { name: "Tepung maizena (B)", unit: "Pcs", price: 25000, category: "Sembako & Bahan Kering", image: "/katalog/tepung-maizena-b.jpg" },
  { name: "Kacang tanah / kacang kupas", unit: "Kg", price: 55000, category: "Sembako & Bahan Kering", image: "/katalog/kacang-tanah-kacang-kupas.jpg" },
  { name: "Beras 5kg", unit: "Zak", price: 90000, category: "Sembako & Bahan Kering", image: "/katalog/beras-5kg.jpg" },
  { name: "Beras 10kg", unit: "Zak", price: 175000, category: "Sembako & Bahan Kering", image: "/katalog/beras-10kg.jpg" },
  { name: "Beras putih per kg", unit: "Kg", price: 20000, category: "Sembako & Bahan Kering", image: "/katalog/beras-putih-per-kg.jpg" },
  { name: "Beras merah", unit: "Kg", price: 0, category: "Sembako & Bahan Kering", image: "/katalog/beras-merah.jpg" },
  { name: "Freshmilk", unit: "Pcs", price: 42000, category: "Sembako & Bahan Kering", image: "/katalog/freshmilk.jpg" },
  { name: "Milac gold", unit: "Pcs", price: 95000, category: "Sembako & Bahan Kering", image: "/katalog/milac-gold.jpg" },
  { name: "Tomato ketchup refill 1kg", unit: "Pcs", price: 25000, category: "Sembako & Bahan Kering", image: "/katalog/tomato-ketchup-refill-1kg.jpg" },
  { name: "Sambal / chilli sauce refill 1kg", unit: "Pcs", price: 65000, category: "Sembako & Bahan Kering", image: "/katalog/sambal-chilli-sauce-refill-1kg.jpg" },
  { name: "Sriracha", unit: "Pcs", price: 73000, category: "Sembako & Bahan Kering", image: "/katalog/sriracha.jpg" },
  { name: "Mayonaise", unit: "Kg", price: 38000, category: "Sembako & Bahan Kering", image: "/katalog/mayonaise.jpg" },
  { name: "Kecap Bango refill 1kg", unit: "Pcs", price: 30000, category: "Sembako & Bahan Kering", image: "/katalog/kecap-bango-refill-1kg.jpg" },
  { name: "Bawang goreng 500gr", unit: "Pcs", price: 65000, category: "Sembako & Bahan Kering", image: "/katalog/bawang-goreng-500gr.jpg" },
  { name: "Bumbu sate", unit: "Pcs", price: 23000, category: "Sembako & Bahan Kering", image: "/katalog/bumbu-sate.jpg" },
  { name: "Bumbu pecel / bumbu kacang", unit: "Pcs", price: 21000, category: "Sembako & Bahan Kering", image: "/katalog/bumbu-pecel-bumbu-kacang.jpg" },
  { name: "Bumbu genep", unit: "Pcs", price: 7000, category: "Sembako & Bahan Kering", image: "/katalog/bumbu-genep.jpg" },
  { name: "Gula pasir", unit: "Kg", price: 22000, category: "Sembako & Bahan Kering", image: "/katalog/gula-pasir.jpg" },
  { name: "Krupuk melinjo / emping", unit: "Kg", price: 112000, category: "Sembako & Bahan Kering", image: "/katalog/krupuk-melinjo-emping.jpg" },
  { name: "Kerupuk bawang", unit: "Pcs", price: 43000, category: "Sembako & Bahan Kering", image: "/katalog/kerupuk-bawang.jpg" },
  { name: "Krupuk udang Fina", unit: "Pcs", price: 38000, category: "Sembako & Bahan Kering", image: "/katalog/krupuk-udang-fina.jpg" },
  { name: "Mie atom", unit: "Pcs", price: 8000, category: "Sembako & Bahan Kering", image: "/katalog/mie-atom.jpg" },
  { name: "Bihun", unit: "Pcs", price: 9000, category: "Sembako & Bahan Kering", image: "/katalog/bihun.jpg" },
  { name: "Kulit lumpia", unit: "Pcs", price: 35000, category: "Sembako & Bahan Kering", image: "/katalog/kulit-lumpia.jpg" },
  { name: "Asam jawa", unit: "Kg", price: 27000, category: "Sembako & Bahan Kering", image: "/katalog/asam-jawa.jpg" },
  { name: "Santan Kara kecil", unit: "Dus", price: 180000, category: "Sembako & Bahan Kering", image: "/katalog/santan-kara-kecil.jpg" },
  { name: "Kemiri", unit: "Kg", price: 65000, category: "Sembako & Bahan Kering", image: "/katalog/kemiri.jpg" },
  { name: "Regal", unit: "Pcs", price: 31000, category: "Sembako & Bahan Kering", image: "/katalog/regal.jpg" },
];

async function seedDemoOrders(adminName: string) {
  const existing = await prisma.order.count();
  if (existing > 0) return 0;

  const catalog = await prisma.product.findMany({ where: { price: { gt: 0 } } });
  const customers = [
    { name: "Warung Sari Rasa", address: "Jl. Danau Tamblingan No. 12, Sanur", method: "CASH" },
    { name: "Cafe Bedugul Asri", address: "Jl. Raya Bedugul, Tabanan", method: "TRANSFER" },
    { name: "Hotel Matahari", address: "Jl. Legian No. 88, Kuta", method: "TEMPO" },
    { name: "Restoran Taman Hijau", address: "Jl. Hayam Wuruk No. 45, Denpasar", method: "TRANSFER" },
    { name: "Dapur Nusantara", address: "Jl. Gatot Subroto Barat No. 7, Denpasar", method: "CASH" },
    { name: "Villa Ubud Retreat", address: "Jl. Raya Sanggingan, Ubud", method: "TEMPO" },
  ];

  const now = new Date();
  let created = 0;

  for (let i = 0; i < 18; i++) {
    const daysAgo = i === 0 ? 0 : i < 4 ? i : Math.floor(i * 1.6);
    const createdDate = new Date(now);
    createdDate.setDate(createdDate.getDate() - daysAgo);
    createdDate.setHours(8 + (i % 8), (i * 7) % 60, 0, 0);

    const dayKey = `${createdDate.getFullYear()}${String(createdDate.getMonth() + 1).padStart(2, "0")}${String(createdDate.getDate()).padStart(2, "0")}`;
    const seq = await prisma.order.count({
      where: {
        createdAt: {
          gte: new Date(createdDate.getFullYear(), createdDate.getMonth(), createdDate.getDate()),
          lt: new Date(createdDate.getFullYear(), createdDate.getMonth(), createdDate.getDate() + 1),
        },
      },
    });

    const customer = customers[i % customers.length];
    const itemCount = 3 + (i % 4);
    const chosen = new Set<number>();
    while (chosen.size < itemCount) {
      chosen.add((i * 7 + chosen.size * 13) % catalog.length);
    }

    const items = Array.from(chosen).map((idx) => {
      const product = catalog[idx];
      const quantity = [0.5, 1, 1.25, 2, 2.5, 3, 4][(idx + i) % 7];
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
    const discount = i % 5 === 0 ? 5000 : 0;
    const shippingCost = i % 3 === 0 ? 15000 : 0;
    const totalAmount = subtotal - discount + shippingCost;
    const status = i % 4 === 0 ? "BELUM_LUNAS" : "LUNAS";

    await prisma.order.create({
      data: {
        invoiceNumber: `INV-RCL-${dayKey}-${String(seq + 1).padStart(3, "0")}`,
        customerName: customer.name,
        customerAddress: customer.address,
        deliveryDate: new Date(createdDate.getTime() + 86400000),
        paymentMethod: customer.method,
        paymentStatus: status,
        discount,
        shippingCost,
        totalAmount,
        createdBy: adminName,
        createdAt: createdDate,
        items: { create: items },
      },
    });
    created++;
  }

  return created;
}

async function seedCustomerOrders(
  customer: { id: string; name: string; address: string | null },
  adminName: string,
  target = 3
) {
  // Tautkan transaksi lama yang dibuat sebelum akun pelanggan ada (nama sama).
  await prisma.order.updateMany({
    where: { customerId: null, customerName: customer.name },
    data: { customerId: customer.id },
  });

  let count = await prisma.order.count({ where: { customerId: customer.id } });
  if (count >= target) return count;

  const catalog = await prisma.product.findMany({
    where: { price: { gt: 0 } },
    orderBy: { name: "asc" },
  });
  if (catalog.length === 0) return count;

  const now = new Date();

  for (let i = count; i < target; i++) {
    const createdDate = new Date(now);
    createdDate.setDate(createdDate.getDate() - (2 + (i - count) * 6));
    createdDate.setHours(9 + i, 20 + i * 5, 0, 0);

    const dayKey = `${createdDate.getFullYear()}${String(createdDate.getMonth() + 1).padStart(2, "0")}${String(createdDate.getDate()).padStart(2, "0")}`;
    let seq = 1;
    let invoiceNumber = `INV-RCL-${dayKey}-${String(seq).padStart(3, "0")}`;
    while (await prisma.order.findUnique({ where: { invoiceNumber } })) {
      seq += 1;
      invoiceNumber = `INV-RCL-${dayKey}-${String(seq).padStart(3, "0")}`;
    }

    const itemCount = 3 + (i % 3);
    const chosen = new Set<number>();
    while (chosen.size < itemCount) {
      chosen.add((i * 11 + chosen.size * 17) % catalog.length);
    }

    const items = Array.from(chosen).map((idx) => {
      const product = catalog[idx];
      const quantity = [1, 1.5, 2, 2.5, 3][(idx + i) % 5];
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
    // Pesanan terbaru dibiarkan belum lunas agar demo status pembayaran terlihat hidup.
    const paymentStatus = i === target - 1 ? "BELUM_LUNAS" : "LUNAS";

    await prisma.order.create({
      data: {
        invoiceNumber,
        customerName: customer.name,
        customerAddress: customer.address,
        deliveryDate: new Date(createdDate.getTime() + 86400000),
        paymentMethod: i % 2 === 0 ? "TRANSFER" : "CASH",
        paymentStatus,
        discount: 0,
        shippingCost: 0,
        totalAmount: subtotal,
        createdBy: adminName,
        customerId: customer.id,
        createdAt: createdDate,
        items: { create: items },
      },
    });
  }

  count = await prisma.order.count({ where: { customerId: customer.id } });
  return count;
}

async function main() {
  const demo = process.argv.includes("--demo");

  console.log("🌱 Seeding database RUCOLA FOOD SUPLIER...");

  const adminPassword = await bcrypt.hash("rucola2026", 10);
  const staffPassword = await bcrypt.hash("staff2026", 10);
  const customerPassword = await bcrypt.hash("pelanggan123", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@rucola.com" },
    update: { name: "Admin Rucola", role: "ADMIN", password: adminPassword },
    create: {
      name: "Admin Rucola",
      email: "admin@rucola.com",
      password: adminPassword,
      role: "ADMIN",
    },
  });

  await prisma.user.upsert({
    where: { email: "staff@rucola.com" },
    update: { name: "Staff Rucola", role: "STAFF", password: staffPassword },
    create: {
      name: "Staff Rucola",
      email: "staff@rucola.com",
      password: staffPassword,
      role: "STAFF",
    },
  });

  const customer = await prisma.user.upsert({
    where: { email: "pelanggan@rucola.com" },
    update: {
      name: "Warung Rucola",
      role: "CUSTOMER",
      password: customerPassword,
      phone: "0812-3456-7890",
      address: "Jl. Danau Tamblingan No. 21, Sanur, Denpasar",
    },
    create: {
      name: "Warung Rucola",
      email: "pelanggan@rucola.com",
      password: customerPassword,
      role: "CUSTOMER",
      phone: "0812-3456-7890",
      address: "Jl. Danau Tamblingan No. 21, Sanur, Denpasar",
    },
  });

  const existingProducts = await prisma.product.count();
  if (existingProducts === 0) {
    await prisma.product.createMany({ data: products });
    console.log(`✅ ${products.length} produk katalog berhasil dibuat.`);
  } else {
    console.log(`ℹ️  Katalog sudah berisi ${existingProducts} produk, seed produk dilewati.`);
  }

  console.log("✅ Akun default:");
  console.log("   Admin     : admin@rucola.com / rucola2026");
  console.log("   Staff     : staff@rucola.com / staff2026");
  console.log("   Pelanggan : pelanggan@rucola.com / pelanggan123");

  const customerOrders = await seedCustomerOrders(
    { id: customer.id, name: customer.name, address: customer.address },
    admin.name
  );
  if (customerOrders > 0) {
    console.log(
      `✅ Akun pelanggan demo siap dengan ${customerOrders} pesanan (menu "Pesanan Saya").`
    );
  }

  if (demo) {
    const count = await seedDemoOrders(admin.name);
    console.log(count > 0 ? `✅ ${count} transaksi demo dibuat.` : "ℹ️  Transaksi sudah ada, demo dilewati.");
  }
}

main()
  .catch((error) => {
    console.error("❌ Seed gagal:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
