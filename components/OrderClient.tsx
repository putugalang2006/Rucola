"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CalendarDays,
  Check,
  CheckCircle2,
  FileText,
  Loader2,
  MapPin,
  MessageCircle,
  Minus,
  Package,
  Pencil,
  Plus,
  ReceiptText,
  Search,
  ShoppingCart,
  UserRound,
  X,
} from "lucide-react";
import { CATEGORIES, PAYMENT_METHODS, PAYMENT_METHOD_LABEL } from "@/lib/constants";
import { buildWhatsAppUrl, createInvoicePdfDocument, InvoiceOrder } from "@/lib/invoice-pdf";
import {
  calculateRegularShipping,
  findShippingRegion,
  SHIPPING_REGIONS,
  type ShippingRegion,
} from "@/lib/shipping";
import { cn, formatQty, formatRupiah, toDateInputValue } from "@/lib/utils";
import { useCart } from "./CartProvider";
import { useDocumentPreview } from "./DocumentPreview";
import ProductThumb from "./ProductThumb";
import ThemeToggle from "./ThemeToggle";
import { useToast } from "./Toast";
import type { Product } from "./KatalogClient";

type ApiOrder = InvoiceOrder & {
  id: string;
  customerAddress: string | null;
};

const ALL = "Semua";

type OrderClientProps = {
  /** "customer" = pelanggan memesan untuk dirinya sendiri (nama/alamat dari profil). */
  mode?: "staff" | "customer";
  profile?: { name: string; address: string | null; phone: string | null };
};

export default function OrderClient({ mode = "staff", profile }: OrderClientProps = {}) {
  const isCustomer = mode === "customer";
  const { items, addItem, removeItem, clearCart } = useCart();
  const { toast } = useToast();
  const { previewPdf } = useDocumentPreview();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(ALL);
  const [mobileTab, setMobileTab] = useState<"produk" | "keranjang">("produk");

  const [customerName, setCustomerName] = useState(profile?.name ?? "");
  const [customerAddress, setCustomerAddress] = useState(profile?.address ?? "");

  /** Data kirim pelanggan (bisa diperbarui langsung dari kartu "Dikirim ke"). */
  const [shipTo, setShipTo] = useState({
    name: profile?.name ?? "",
    address: profile?.address ?? "",
    phone: profile?.phone ?? null,
  });
  const [editingShipTo, setEditingShipTo] = useState(false);
  const [draftAddress, setDraftAddress] = useState(profile?.address ?? "");
  const [savingShipTo, setSavingShipTo] = useState(false);
  const [deliveryDate, setDeliveryDate] = useState(toDateInputValue());
  const [paymentMethod, setPaymentMethod] = useState<string>("CASH");
  const [paymentStatus, setPaymentStatus] = useState<string>("LUNAS");
  const [discount, setDiscount] = useState("0");
  const [shippingCost, setShippingCost] = useState("0");
  const [shippingRegion, setShippingRegion] = useState("");
  const [shippingAuto, setShippingAuto] = useState(true);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [successOrder, setSuccessOrder] = useState<ApiOrder | null>(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await fetch("/api/products", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Gagal memuat produk.");
      setProducts(data.products);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Gagal memuat produk.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const availableProducts = useMemo(
    () => products.filter((product) => product.isActive && product.price > 0),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return availableProducts.filter((product) => {
      if (category !== ALL && product.category !== category) return false;
      if (query && !product.name.toLowerCase().includes(query)) return false;
      return true;
    });
  }, [availableProducts, search, category]);

  const subtotal = items.reduce(
    (sum, item) => sum + Math.round(item.price * item.quantity),
    0
  );
  const discountValue = Math.max(0, Number.parseInt(discount.replace(/[^\d]/g, ""), 10) || 0);
  const shippingValue = Math.max(0, Number.parseInt(shippingCost.replace(/[^\d]/g, ""), 10) || 0);
  const selectedShippingRegion = findShippingRegion(shippingRegion);
  const recommendedShipping = calculateRegularShipping(selectedShippingRegion, subtotal);
  const effectiveShipping = isCustomer ? recommendedShipping : shippingValue;
  const grandTotal = Math.max(0, subtotal - discountValue + effectiveShipping);

  /** Selama Admin belum mengubah ongkir manual, tarif mengikuti zona tujuan. */
  useEffect(() => {
    if (isCustomer || !shippingAuto) return;
    const region = findShippingRegion(shippingRegion);
    if (!region) return;
    setShippingCost(String(calculateRegularShipping(region, subtotal)));
  }, [isCustomer, shippingAuto, shippingRegion, subtotal]);

  function handleShippingRegionChange(value: string) {
    setShippingRegion(value);
    const region = findShippingRegion(value);
    if (!region) {
      setShippingAuto(false);
      setShippingCost("0");
      return;
    }
    setShippingAuto(true);
    setShippingCost(String(calculateRegularShipping(region, subtotal)));
  }

  function handleAdd(product: Product) {
    addItem(
      { id: product.id, name: product.name, unit: product.unit, price: product.price, image: product.image },
      1
    );
    toast(`${product.name} masuk keranjang.`);
  }

  /** Simpan alamat kirim pelanggan ke profil, tanpa meninggalkan halaman pesanan. */
  async function saveShipTo() {
    setSavingShipTo(true);
    try {
      const response = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: shipTo.name || customerName.trim(),
          phone: shipTo.phone,
          address: draftAddress.trim() || null,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Gagal menyimpan alamat.");

      setShipTo({
        name: data.user.name as string,
        address: (data.user.address as string) ?? "",
        phone: (data.user.phone as string | null) ?? null,
      });
      setEditingShipTo(false);
      toast("Alamat pengiriman diperbarui.");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Gagal menyimpan alamat.", "error");
    } finally {
      setSavingShipTo(false);
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);

    if (items.length === 0) {
      setFormError("Keranjang masih kosong. Tambahkan barang terlebih dahulu.");
      setMobileTab("produk");
      return;
    }
    if (customerName.trim().length < 2 && !isCustomer) {
      setFormError("Nama pelanggan wajib diisi (minimal 2 karakter).");
      return;
    }
    if (isCustomer && !shipTo.address.trim()) {
      setFormError("Alamat pengiriman belum diisi. Klik \"Ubah alamat\" pada kartu Dikirim ke.");
      return;
    }
    if (!shippingRegion) {
      setFormError("Pilih kabupaten/kota tujuan pengiriman agar ongkir dihitung otomatis.");
      return;
    }
    if (!isCustomer && discountValue > subtotal) {
      setFormError("Diskon tidak boleh melebihi subtotal belanja.");
      return;
    }

    setSaving(true);
    try {
      const localDelivery = new Date(`${deliveryDate}T12:00:00`);
      if (Number.isNaN(localDelivery.getTime())) {
        throw new Error("Tanggal kirim tidak valid.");
      }

      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: isCustomer
            ? shipTo.name || customerName.trim()
            : customerName.trim(),
          customerAddress: isCustomer
            ? shipTo.address.trim() || null
            : customerAddress.trim() || null,
          shippingRegency: shippingRegion,
          deliveryDate: localDelivery.toISOString(),
          paymentMethod,
          paymentStatus: isCustomer ? "BELUM_LUNAS" : paymentStatus,
          discount: isCustomer ? 0 : discountValue,
          shippingCost: effectiveShipping,
          items: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Gagal menyimpan transaksi.");

      const order = data.order as ApiOrder;
      setSuccessOrder(order);
      clearCart();
      setDiscount("0");
      setShippingCost("0");
      setShippingRegion("");
      setShippingAuto(true);
      if (!isCustomer) {
        setCustomerName("");
        setCustomerAddress("");
      }
      setMobileTab("produk");

      try {
        const document = await createInvoicePdfDocument(order);
        previewPdf({
          title: `Nota ${order.invoiceNumber}`,
          fileName: document.fileName,
          blob: document.blob,
        });
        toast("Transaksi tersimpan. Pratinjau nota sudah dibuka.", "info");
      } catch {
        toast("Transaksi tersimpan, tetapi pratinjau nota gagal dibuat. Coba lagi.", "error");
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Gagal menyimpan transaksi.");
    } finally {
      setSaving(false);
    }
  }

  async function handlePreviewNota() {
    if (!successOrder) return;
    try {
      const document = await createInvoicePdfDocument(successOrder);
      previewPdf({
        title: `Nota ${successOrder.invoiceNumber}`,
        fileName: document.fileName,
        blob: document.blob,
      });
    } catch {
      toast("Gagal membuat pratinjau nota. Coba lagi.", "error");
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-gold">
            <ReceiptText className="h-3.5 w-3.5" />
            {isCustomer ? "Pesanan Pelanggan" : "Order Form"}
          </div>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-ivory sm:text-3xl">
            {isCustomer ? "Buat Pesanan" : "Buat Order Baru"}
          </h1>
          <p className="mt-1 text-sm text-lavender">
            {isCustomer
              ? "Pilih barang, tentukan tanggal kirim, lalu kirim pesanan ke RUCOLA."
              : "Pilih barang, isi detail pelanggan, lalu simpan dan pratinjau nota PDF."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <ThemeToggle className="hidden lg:inline-flex" />
          <Link
            href={isCustomer ? "/pesanan" : "/transaksi"}
            className="btn-secondary"
          >
            <ReceiptText className="h-4 w-4" />
            {isCustomer ? "Pesanan Saya" : "Riwayat Transaksi"}
          </Link>
        </div>
      </div>

      {/* Tab mobile */}
      <div className="anim-rise grid grid-cols-2 gap-1 rounded-xl border border-gold/20 bg-midnight p-1 xl:hidden" style={{ animationDelay: "60ms" }}>
        <button
          type="button"
          onClick={() => setMobileTab("produk")}
          className={cn(
            "flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition",
            mobileTab === "produk"
              ? "bg-gradient-to-r from-gold to-forest-700 text-white shadow-gold-sm"
              : "text-lavender hover:bg-aubergine"
          )}
        >
          <Package className="h-4 w-4" />
          Pilih Barang
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("keranjang")}
          className={cn(
            "flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition",
            mobileTab === "keranjang"
              ? "bg-gradient-to-r from-gold to-forest-700 text-white shadow-gold-sm"
              : "text-lavender hover:bg-aubergine"
          )}
        >
          <ShoppingCart className="h-4 w-4" />
          Keranjang
          {items.length > 0 && (
            <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-black/25 px-1 text-[9px] font-bold">
              {items.length}
            </span>
          )}
        </button>
      </div>

      <div
        key={mobileTab}
        className="grid items-start gap-4 xl:grid-cols-[1.12fr_0.88fr]"
      >
        {/* Kolom produk */}
        <section
          className={cn(
            "card anim-rise overflow-hidden",
            mobileTab !== "produk" && "hidden xl:block"
          )}
          style={{ animationDelay: "100ms" }}
        >
          <div className="border-b border-gold/15 p-3.5 sm:p-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-lavender/60" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari barang untuk ditambahkan..."
                className="input pl-10"
              />
            </div>
            <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-1">
              {[ALL, ...CATEGORIES].map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCategory(item)}
                  className={cn(
                    "shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold transition-all duration-200",
                    category === item
                      ? "pill-active border-accent/70 bg-gradient-to-r from-gold to-forest-700 text-white"
                      : "border-gold/20 bg-midnight text-lavender hover:border-accent/50 hover:bg-panel-hover hover:text-champagne"
                  )}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="max-h-[calc(100vh-280px)] min-h-[320px] overflow-y-auto xl:max-h-[calc(100vh-230px)]">
            {loading ? (
              <div className="space-y-1 p-3">
                {Array.from({ length: 7 }).map((_, index) => (
                  <div key={index} className="flex animate-pulse items-center gap-3 rounded-xl p-2.5">
                    <div className="h-9 w-9 rounded-lg bg-aubergine" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3 w-1/2 rounded bg-aubergine" />
                      <div className="h-2.5 w-1/4 rounded bg-aubergine" />
                    </div>
                  </div>
                ))}
              </div>
            ) : loadError ? (
              <div className="p-6 text-center">
                <AlertCircle className="mx-auto h-8 w-8 text-red-400" />
                <p className="mt-2 text-sm text-red-600">{loadError}</p>
                <button type="button" onClick={loadProducts} className="btn-secondary mt-3">
                  Coba lagi
                </button>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                <Package className="h-8 w-8 text-gold/25" />
                <p className="mt-3 text-sm font-bold tracking-tight text-ivory">Barang tidak ditemukan</p>
                <p className="mt-1 text-xs text-lavender">
                  Barang dengan harga belum diset tidak dapat diorder.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-white/5">
                {filteredProducts.map((product, index) => {
                  const inCart = items.find((item) => item.productId === product.id);
                  return (
                    <li
                      key={product.id}
                      style={index < 12 ? { animationDelay: `${index * 22}ms` } : undefined}
                      className={cn(
                        "group flex items-center gap-3 px-3.5 py-2.5 transition-colors duration-200 hover:bg-emerald-950/30 sm:px-4",
                        index < 12 && "anim-fade"
                      )}
                    >
                      <ProductThumb
                        src={product.image}
                        alt={product.name}
                        className="h-10 w-10"
                        iconClassName="h-4 w-4"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold text-ivory">
                          {product.name}
                        </p>
                        <p className="mt-0.5 text-[10px] text-lavender">
                          {formatRupiah(product.price)} / {product.unit}
                          {inCart && (
                            <span className="ml-1.5 inline-flex items-center rounded-full border border-gold/30 bg-success-surface px-1.5 py-0.5 text-[9px] font-bold text-champagne">
                              {formatQty(inCart.quantity)} {product.unit} di keranjang
                            </span>
                          )}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAdd(product)}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-r from-gold to-forest-700 text-white transition-all duration-150 hover:brightness-110 hover:shadow-[0_0_18px_-2px_rgba(46,139,87,0.75)] active:scale-95"
                        aria-label={`Tambah ${product.name}`}
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <div className="border-t border-accent/15 bg-table-head/70 px-4 py-2 text-[10px] text-lavender">
            {filteredProducts.length} barang tersedia untuk diorder
          </div>
        </section>

        {/* Kolom keranjang & form */}
        <section
          className={cn(
            "anim-rise space-y-4 xl:sticky xl:top-6",
            mobileTab !== "keranjang" && "hidden xl:block"
          )}
          style={{ animationDelay: "160ms" }}
        >
          <form
            onSubmit={handleSubmit}
            className="cart-panel overflow-hidden rounded-2xl border border-accent/25 bg-surface-card/90 backdrop-blur-md"
          >
            <div className="flex items-center justify-between border-b border-accent/15 bg-gradient-to-r from-success-surface-soft/70 via-surface-card/40 to-transparent px-4 py-3">
              <div className="flex items-center gap-2">
                <ShoppingCart className="h-4 w-4 text-gold" />
                <h2 className="text-sm font-bold tracking-tight text-ivory">Keranjang Belanja</h2>
                <span className="rounded-full border border-gold/25 bg-aubergine px-2 py-0.5 text-[10px] font-bold text-champagne">
                  {items.length} item
                </span>
              </div>
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    clearCart();
                    toast("Keranjang dikosongkan.", "info");
                  }}
                  className="text-[10px] font-semibold text-lavender transition hover:text-red-400"
                >
                  Kosongkan
                </button>
              )}
            </div>

            {items.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-10 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-gold/20 bg-aubergine text-gold">
                  <ShoppingCart className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-bold tracking-tight text-ivory">Keranjang kosong</p>
                <p className="mt-1 text-xs text-lavender">
                  Tambahkan barang dari daftar di samping.
                </p>
                <button
                  type="button"
                  onClick={() => setMobileTab("produk")}
                  className="btn-secondary mt-4 xl:hidden"
                >
                  Pilih Barang
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-white/5">
                {items.map((item, index) => (
                  <li
                    key={item.productId}
                    style={index < 8 ? { animationDelay: `${index * 30}ms` } : undefined}
                    className={cn("px-4 py-3", index < 8 && "anim-fade")}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 flex-1 items-start gap-2.5">
                        <ProductThumb
                          src={item.image}
                          alt={item.name}
                          className="h-9 w-9"
                          iconClassName="h-3.5 w-3.5"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[13px] font-semibold leading-snug text-ivory">
                            {item.name}
                          </p>
                          <p className="mt-0.5 text-[10px] text-lavender">
                            {formatRupiah(item.price)} / {item.unit}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.productId)}
                        className="rounded-md p-1 text-lavender/50 transition hover:bg-red-50 hover:text-red-400"
                        aria-label={`Hapus ${item.name}`}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <QuantityControl
                        productId={item.productId}
                        quantity={item.quantity}
                        unit={item.unit}
                      />
                      <div className="text-right">
                        <p className="text-sm font-bold text-gold">
                          {formatRupiah(Math.round(item.price * item.quantity))}
                        </p>
                        <p className="text-[9px] text-lavender/60">
                          {formatQty(item.quantity)} {item.unit}
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="border-t border-accent/15 bg-table-head/70 p-4">
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-lavender">
                  <span>Subtotal</span>
                  <span className="font-semibold text-ivory">{formatRupiah(subtotal)}</span>
                </div>
                {isCustomer ? (
                  <div className="flex items-center justify-between text-lavender">
                    <span>Ongkir</span>
                    <span
                      className={cn(
                        "font-semibold tabular-nums",
                        effectiveShipping === 0 ? "text-champagne" : "text-ivory"
                      )}
                    >
                      {selectedShippingRegion
                        ? subtotal === 0
                          ? "—"
                          : effectiveShipping === 0
                            ? "Gratis"
                            : formatRupiah(effectiveShipping)
                        : "Pilih tujuan"}
                    </span>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between text-lavender">
                      <span>Diskon (Rp)</span>
                      <input
                        type="number"
                        min={0}
                        step={1000}
                        value={discount}
                        onChange={(event) => setDiscount(event.target.value)}
                        className="w-28 rounded-lg border border-gold/30 bg-inset px-2 py-1 text-right text-xs font-semibold text-ivory outline-none transition focus:border-accent/70 focus:ring-2 focus:ring-accent/20"
                      />
                    </div>
                    <div className="flex items-center justify-between text-lavender">
                      <span>Ongkir (Rp)</span>
                      <input
                        type="number"
                        min={0}
                        step={1000}
                        value={shippingCost}
                        onChange={(event) => {
                          setShippingCost(event.target.value);
                          setShippingAuto(false);
                        }}
                        className="w-28 rounded-lg border border-gold/30 bg-inset px-2 py-1 text-right text-xs font-semibold text-ivory outline-none transition focus:border-accent/70 focus:ring-2 focus:ring-accent/20"
                      />
                    </div>
                    {selectedShippingRegion && !shippingAuto && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => setShippingAuto(true)}
                          className="text-[9px] font-semibold text-gold transition hover:text-champagne"
                        >
                          Pakai tarif zona
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
              {/* Grand total — aksen tegas & elegan */}
              <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-accent/35 bg-gradient-to-r from-success-surface-soft/90 via-success-muted/70 to-surface-card/40 px-3.5 py-2.5 shadow-[0_10px_26px_-16px_rgba(46,139,87,0.85)]">
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-champagne/80">
                  Grand Total
                </span>
                <span className="text-xl font-bold tabular-nums text-gold drop-shadow-[0_0_14px_rgba(46,139,87,0.35)]">
                  {formatRupiah(grandTotal)}
                </span>
              </div>
            </div>

            <div className="space-y-3.5 border-t border-accent/15 p-4">
              {isCustomer ? (
                <div className="rounded-xl border border-accent/25 bg-table-head/70 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-lavender/60">
                      Dikirim ke
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftAddress(shipTo.address);
                        setEditingShipTo((value) => !value);
                      }}
                      className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-gold transition hover:bg-success-surface hover:text-champagne"
                    >
                      {editingShipTo ? (
                        <X className="h-3 w-3" />
                      ) : (
                        <Pencil className="h-3 w-3" />
                      )}
                      {editingShipTo ? "Batal" : "Ubah alamat"}
                    </button>
                  </div>

                  <p className="mt-1 text-sm font-semibold text-ivory">
                    {shipTo.name || customerName}
                  </p>

                  {editingShipTo ? (
                    <>
                      <textarea
                        rows={2}
                        value={draftAddress}
                        onChange={(event) => setDraftAddress(event.target.value)}
                        placeholder="Alamat lengkap pengiriman"
                        className="input mt-1.5 resize-none text-[11px]"
                      />
                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <Link
                          href="/profil"
                          className="text-[10px] font-semibold text-gold underline-offset-2 transition-colors hover:text-champagne hover:underline"
                        >
                          Lengkapi profil
                        </Link>
                        <button
                          type="button"
                          onClick={() => void saveShipTo()}
                          disabled={savingShipTo || draftAddress.trim().length < 4}
                          className="flex items-center gap-1 rounded-lg border border-accent/45 bg-forest-800 px-2.5 py-1.5 text-[10px] font-semibold text-champagne transition hover:border-gold/50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {savingShipTo ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Check className="h-3 w-3" />
                          )}
                          Simpan alamat
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="mt-1 flex items-start gap-1.5 text-[11px] leading-relaxed text-lavender">
                        <MapPin className="mt-0.5 h-3 w-3 shrink-0" />
                        <span>
                          {shipTo.address ||
                            'Alamat belum diisi — klik "Ubah alamat" untuk melengkapinya.'}
                        </span>
                      </p>
                      {shipTo.phone && (
                        <p className="mt-1 text-[11px] text-lavender">Telp/WA: {shipTo.phone}</p>
                      )}
                    </>
                  )}

                  <div className="mt-2.5 border-t border-accent/15 pt-2.5">
                    <label htmlFor="shippingRegion" className="label mb-1 text-[10px]">
                      Kabupaten/Kota Tujuan <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="shippingRegion"
                      required
                      value={shippingRegion}
                      onChange={(event) => handleShippingRegionChange(event.target.value)}
                      className="input py-2 text-xs"
                    >
                      <option value="">Pilih kabupaten/kota…</option>
                      {SHIPPING_REGIONS.map((region) => (
                        <option key={region.name} value={region.name}>
                          {region.name}
                        </option>
                      ))}
                    </select>
                    <ShippingRegionHint region={selectedShippingRegion} />
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <label htmlFor="customerName" className="label">
                      Nama Pelanggan / Restoran / Hotel <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-lavender/60" />
                      <input
                        id="customerName"
                        required
                        value={customerName}
                        onChange={(event) => setCustomerName(event.target.value)}
                        placeholder="Contoh: Warung Sari Rasa"
                        className="input pl-10"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="customerAddress" className="label">
                      Alamat Pengiriman{" "}
                      <span className="font-normal normal-case text-lavender/60">(opsional)</span>
                    </label>
                    <div className="relative">
                      <MapPin className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-lavender/60" />
                      <textarea
                        id="customerAddress"
                        rows={2}
                        value={customerAddress}
                        onChange={(event) => setCustomerAddress(event.target.value)}
                        placeholder="Alamat lengkap pengiriman"
                        className="input resize-none pl-10"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="shippingRegion" className="label">
                      Kabupaten/Kota Tujuan <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="shippingRegion"
                      required
                      value={shippingRegion}
                      onChange={(event) => handleShippingRegionChange(event.target.value)}
                      className="input"
                    >
                      <option value="">Pilih kabupaten/kota…</option>
                      {SHIPPING_REGIONS.map((region) => (
                        <option key={region.name} value={region.name}>
                          {region.name}
                        </option>
                      ))}
                    </select>
                    <ShippingRegionHint region={selectedShippingRegion} showBulk />
                  </div>
                </>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="deliveryDate" className="label">Tanggal Kirim</label>
                  <div className="relative">
                    <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-lavender/60" />
                    <input
                      id="deliveryDate"
                      type="date"
                      value={deliveryDate}
                      onChange={(event) => setDeliveryDate(event.target.value)}
                      className="input pl-10 text-xs"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="paymentMethod" className="label">Metode Bayar</label>
                  <select
                    id="paymentMethod"
                    value={paymentMethod}
                    onChange={(event) => setPaymentMethod(event.target.value)}
                    className="input"
                  >
                    {PAYMENT_METHODS.map((method) => (
                      <option key={method} value={method}>
                        {PAYMENT_METHOD_LABEL[method]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {isCustomer ? (
                <div className="flex items-start gap-2 rounded-xl border border-accent/25 bg-table-head/70 px-3 py-2.5 text-[11px] leading-relaxed text-lavender">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                  <span>
                    Status pesanan dimulai dari{" "}
                    <strong className="text-ivory">Belum Lunas</strong>. Admin RUCOLA akan
                    mengonfirmasi pembayaran pada halaman Pesanan Saya.
                  </span>
                </div>
              ) : (
                <div>
                  <span className="label">Status Pembayaran</span>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { value: "LUNAS", label: "Lunas", tone: "brand" },
                      { value: "BELUM_LUNAS", label: "Belum Lunas", tone: "amber" },
                    ].map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setPaymentStatus(option.value)}
                        className={cn(
                          "flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition",
                          paymentStatus === option.value
                            ? option.value === "LUNAS"
                              ? "border-gold/60 bg-success-surface text-champagne"
                              : "border-amber-400/60 bg-amber-50 text-amber-400"
                            : "border-gold/20 bg-midnight text-lavender hover:border-gold/40 hover:text-champagne"
                        )}
                      >
                        {option.value === "LUNAS" ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <AlertCircle className="h-3.5 w-3.5" />
                        )}
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {formError && (
                <div className="flex items-start gap-2 rounded-xl border border-red-300/40 bg-red-50 px-3 py-2.5 text-[11px] font-medium text-red-400">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {formError}
                </div>
              )}

              <button
                type="submit"
                disabled={saving || items.length === 0}
                className="btn-primary w-full py-3"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {isCustomer ? "Mengirim pesanan..." : "Menyimpan transaksi..."}
                  </>
                ) : (
                  <>
                    <FileText className="h-4 w-4" />
                    {isCustomer
                      ? "Kirim Pesanan & Pratinjau Nota"
                      : "Simpan Transaksi & Pratinjau Nota"}
                  </>
                )}
              </button>
              <p className="text-center text-[10px] leading-relaxed text-lavender/60">
                {isCustomer
                  ? "Pesanan langsung diteruskan ke admin RUCOLA. Ongkir dihitung otomatis sesuai kabupaten/kota tujuan."
                  : "Harga final mengikuti katalog saat transaksi disimpan; ongkir dapat disesuaikan manual."}
              </p>
            </div>
          </form>
        </section>
      </div>

      {successOrder && (
        <SuccessModal
          order={successOrder}
          isCustomer={isCustomer}
          onClose={() => setSuccessOrder(null)}
          onPreview={handlePreviewNota}
        />
      )}
    </div>
  );
}

function ShippingRegionHint({
  region,
  showBulk = false,
}: {
  region: ShippingRegion | null;
  showBulk?: boolean;
}) {
  if (!region) {
    return (
      <p className="mt-1 text-[10px] leading-relaxed text-lavender/60">
        Pilih kabupaten/kota tujuan agar ongkir dihitung otomatis.
      </p>
    );
  }

  const bulkLabel = region.bulkCostMax
    ? `${formatRupiah(region.bulkCost)} – ${formatRupiah(region.bulkCostMax)}`
    : formatRupiah(region.bulkCost);

  return (
    <div className="mt-1.5 space-y-0.5 rounded-lg border border-accent/20 bg-table-head/80 px-2.5 py-1.5 text-[10px] leading-relaxed text-lavender">
      <p className="font-semibold text-champagne">{region.zoneLabel}</p>
      <p>
        Reguler: {region.regularCost === 0 ? "Gratis" : formatRupiah(region.regularCost)}
        {showBulk && (
          <>
            {" · "}
            Partai/Dus: {region.bulkCost === 0 ? "Gratis" : bulkLabel}
          </>
        )}
      </p>
      <p>
        {region.freeMin > 0
          ? `Gratis ongkir untuk belanja ≥ ${formatRupiah(region.freeMin)}.`
          : "Gratis ongkir tanpa minimum."}
      </p>
    </div>
  );
}

function QuantityControl({
  productId,
  quantity,
  unit,
}: {
  productId: string;
  quantity: number;
  unit: string;
}) {
  const { updateQuantity } = useCart();
  const [draft, setDraft] = useState(formatQty(quantity));

  useEffect(() => {
    setDraft(formatQty(quantity));
  }, [quantity]);

  function commit() {
    const parsed = Number.parseFloat(draft.replace(",", "."));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      updateQuantity(productId, 0);
      return;
    }
    const rounded = Math.round(parsed * 100) / 100;
    updateQuantity(productId, rounded);
  }

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={() =>
          updateQuantity(productId, Math.max(0, Math.round((quantity - 0.25) * 100) / 100))
        }
        className="flex h-7 w-7 items-center justify-center rounded-md border border-gold/25 bg-inset text-lavender transition hover:bg-aubergine hover:text-gold active:scale-95"
        aria-label="Kurangi kuantitas"
      >
        <Minus className="h-3 w-3" />
      </button>
      <div className="flex h-7 w-[68px] items-center overflow-hidden rounded-md border border-gold/25 bg-inset">
        <input
          type="text"
          inputMode="decimal"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              commit();
            }
          }}
          className="w-full px-1.5 text-center text-[11px] font-semibold text-ivory outline-none"
          aria-label={`Kuantitas dalam ${unit}`}
        />
        <span className="border-l border-gold/15 px-1.5 text-[9px] text-lavender/60">{unit}</span>
      </div>
      <button
        type="button"
        onClick={() =>
          updateQuantity(productId, Math.round((quantity + 0.25) * 100) / 100)
        }
        className="flex h-7 w-7 items-center justify-center rounded-md border border-gold/25 bg-inset text-lavender transition hover:bg-aubergine hover:text-gold active:scale-95"
        aria-label="Tambah kuantitas"
      >
        <Plus className="h-3 w-3" />
      </button>
    </div>
  );
}

function SuccessModal({
  order,
  isCustomer = false,
  onClose,
  onPreview,
}: {
  order: ApiOrder;
  isCustomer?: boolean;
  onClose: () => void;
  onPreview: () => void;
}) {
  return (
    <div className="anim-fade fixed inset-0 z-[75] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="anim-pop w-full max-w-md overflow-hidden rounded-2xl border border-gold/25 bg-midnight shadow-card">
        <div className="hero-emerald bg-gradient-to-br from-forest-800 to-forest-700 px-6 py-6 text-center text-ivory">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-midnight/40 text-gold ring-1 ring-gold/50">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h2 className="mt-3 text-lg font-bold tracking-tight">
            {isCustomer ? "Pesanan Terkirim!" : "Transaksi Berhasil!"}
          </h2>
          <p className="mt-1 text-xs text-champagne">
            Pratinjau nota PDF siap diperiksa sebelum diunduh.
          </p>
        </div>

        <div className="space-y-3 px-6 py-5">
          <div className="rounded-xl border border-gold/25 bg-aubergine/60 p-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-lavender">Nomor Invoice</span>
              <span className="font-bold text-gold">{order.invoiceNumber}</span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-xs">
              <span className="text-lavender">Pelanggan</span>
              <span className="max-w-[60%] truncate text-right font-semibold text-ivory">
                {order.customerName}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-xs">
              <span className="text-lavender">Status</span>
              <span
                className={cn(
                  "badge",
                  order.paymentStatus === "LUNAS"
                    ? "border border-gold/30 bg-success-surface text-champagne"
                    : "border border-amber-400/40 bg-amber-100 text-amber-400"
                )}
              >
                {order.paymentStatus === "LUNAS" ? "Lunas" : "Belum Lunas"}
              </span>
            </div>
            <div className="mt-2.5 flex items-center justify-between border-t border-dashed border-gold/25 pt-2.5">
              <span className="text-[11px] font-bold uppercase tracking-wide text-lavender">
                Grand Total
              </span>
              <span className="text-base font-bold tabular-nums text-gold">
                {formatRupiah(order.totalAmount)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={onPreview} className="btn-secondary text-xs">
              <FileText className="h-4 w-4" />
              Lihat Nota PDF
            </button>
            <a
              href={buildWhatsAppUrl(order)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-3 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#1fbe5a]"
            >
              <MessageCircle className="h-4 w-4" />
              Kirim ke WhatsApp
            </a>
          </div>

          <button type="button" onClick={onClose} className="btn-primary w-full">
            {isCustomer ? "Buat Pesanan Lagi" : "Buat Order Baru"}
          </button>
        </div>
      </div>
    </div>
  );
}
