/**
 * Zonasi & tarif ongkir RUCOLA untuk seluruh Bali.
 * Sumber: daftar zonasi internal — pusat distribusi Kota Denpasar & Kabupaten Badung.
 *
 * Tarif reguler dipakai untuk perhitungan otomatis. Tarif partai/dus ditampilkan
 * sebagai acuan dan dapat diisi manual oleh Admin pada kolom Ongkir.
 */
export type ShippingRegion = {
  name: string;
  zone: 1 | 2 | 3 | 4;
  zoneLabel: string;
  regularCost: number;
  /** Tarif partai/dus minimum (20–100 kg). */
  bulkCost: number;
  /** Batas atas tarif partai/dus bila tarifnya berupa rentang. */
  bulkCostMax?: number;
  /** Subtotal minimum agar ongkir gratis; 0 = tanpa minimum. */
  freeMin: number;
};

export const SHIPPING_REGIONS: readonly ShippingRegion[] = [
  {
    name: "Kota Denpasar",
    zone: 1,
    zoneLabel: "Zona 1 (Inti)",
    regularCost: 0,
    bulkCost: 0,
    freeMin: 0,
  },
  {
    name: "Kabupaten Badung",
    zone: 1,
    zoneLabel: "Zona 1 (Inti)",
    regularCost: 0,
    bulkCost: 0,
    freeMin: 0,
  },
  {
    name: "Kabupaten Gianyar",
    zone: 2,
    zoneLabel: "Zona 2 (Berbatasan)",
    regularCost: 20000,
    bulkCost: 50000,
    freeMin: 750000,
  },
  {
    name: "Kabupaten Tabanan",
    zone: 2,
    zoneLabel: "Zona 2 (Berbatasan)",
    regularCost: 20000,
    bulkCost: 50000,
    freeMin: 750000,
  },
  {
    name: "Kabupaten Klungkung",
    zone: 3,
    zoneLabel: "Zona 3 (Menengah)",
    regularCost: 35000,
    bulkCost: 85000,
    freeMin: 1250000,
  },
  {
    name: "Kabupaten Bangli",
    zone: 3,
    zoneLabel: "Zona 3 (Menengah)",
    regularCost: 35000,
    bulkCost: 85000,
    freeMin: 1250000,
  },
  {
    name: "Kabupaten Karangasem",
    zone: 4,
    zoneLabel: "Zona 4 (Jauh)",
    regularCost: 65000,
    bulkCost: 150000,
    bulkCostMax: 185000,
    freeMin: 2000000,
  },
  {
    name: "Kabupaten Buleleng",
    zone: 4,
    zoneLabel: "Zona 4 (Jauh)",
    regularCost: 65000,
    bulkCost: 150000,
    bulkCostMax: 185000,
    freeMin: 2000000,
  },
  {
    name: "Kabupaten Jembrana",
    zone: 4,
    zoneLabel: "Zona 4 (Jauh)",
    regularCost: 65000,
    bulkCost: 150000,
    bulkCostMax: 185000,
    freeMin: 2000000,
  },
];

export function findShippingRegion(
  name: string | null | undefined
): ShippingRegion | null {
  if (!name) return null;
  return SHIPPING_REGIONS.find((region) => region.name === name) ?? null;
}

/**
 * Ongkir otomatis memakai tarif reguler, kecuali subtotal sudah mencapai
 * batas gratis ongkir (atau subtotal masih kosong).
 */
export function calculateRegularShipping(
  region: ShippingRegion | null | undefined,
  subtotal: number
): number {
  if (!region || subtotal <= 0) return 0;
  return subtotal >= region.freeMin ? 0 : region.regularCost;
}