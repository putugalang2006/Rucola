export const COMPANY = {
  name: "RUCOLA FOOD SUPLIER",
  tagline: "Supplier Sayur, Buah & Bahan Kering Segar",
  location: "Bedugul - Denpasar",
  phone: "0815-2939-2014",
  phoneIntl: "6281529392014",
  email: "admin@rucola.com",
};

export const CATEGORIES = [
  "Sayur & Bumbu",
  "Herbs & Salad",
  "Buah",
  "Protein & Olahan",
  "Sembako & Bahan Kering",
] as const;

export const PAYMENT_METHODS = ["CASH", "TRANSFER", "TEMPO"] as const;
export const PAYMENT_METHOD_LABEL: Record<string, string> = {
  CASH: "Cash",
  TRANSFER: "Transfer",
  TEMPO: "Tempo",
};

export const PAYMENT_STATUSES = ["LUNAS", "BELUM_LUNAS"] as const;
export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  LUNAS: "Lunas",
  BELUM_LUNAS: "Belum Lunas",
};

/** Status pembatalan pesanan oleh pelanggan (perlu konfirmasi Admin). */
export const CANCEL_STATUSES = ["NONE", "PENDING", "APPROVED", "REJECTED"] as const;
export const CANCEL_STATUS_LABEL: Record<string, string> = {
  NONE: "Aktif",
  PENDING: "Menunggu Konfirmasi",
  APPROVED: "Dibatalkan",
  REJECTED: "Pembatalan Ditolak",
};

export const SESSION_COOKIE = "rucola_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7;
