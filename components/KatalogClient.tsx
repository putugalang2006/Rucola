"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  ChevronDown,
  CircleSlash,
  Edit3,
  Leaf,
  Loader2,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShoppingCart,
  Trash2,
  X,
} from "lucide-react";
import { CATEGORIES } from "@/lib/constants";
import { cn, formatRupiah } from "@/lib/utils";
import { useCart } from "./CartProvider";
import ProductThumb from "./ProductThumb";
import ThemeToggle from "./ThemeToggle";
import { useToast } from "./Toast";

export type Product = {
  id: string;
  name: string;
  category: string;
  unit: string;
  price: number;
  image: string | null;
  isActive: boolean;
  updatedAt: string;
};

const ALL = "Semua";
const UNITS = ["Kg", "Pcs", "Ikat", "Krat", "Zak", "Bks", "Dus"];

export default function KatalogClient({ isAdmin }: { isAdmin: boolean }) {
  const { addItem } = useCart();
  const { toast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>(ALL);
  const [showInactive, setShowInactive] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [priceDraft, setPriceDraft] = useState("");
  const [savingPriceId, setSavingPriceId] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (isAdmin && showInactive) params.set("all", "1");
      const response = await fetch(`/api/products${params.size ? `?${params}` : ""}`, {
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Gagal memuat katalog.");
      setProducts(data.products);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat katalog.");
    } finally {
      setLoading(false);
    }
  }, [isAdmin, showInactive]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((product) => {
      if (!showInactive && !product.isActive) return false;
      if (category !== ALL && product.category !== category) return false;
      if (query && !product.name.toLowerCase().includes(query)) return false;
      return true;
    });
  }, [products, search, category, showInactive]);

  const stats = useMemo(() => {
    const active = products.filter((product) => product.isActive);
    return {
      total: active.length,
      priced: active.filter((product) => product.price > 0).length,
      unpriced: active.filter((product) => product.price === 0).length,
    };
  }, [products]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { [ALL]: 0 };
    for (const product of products) {
      if (!product.isActive) continue;
      counts[ALL] = (counts[ALL] ?? 0) + 1;
      counts[product.category] = (counts[product.category] ?? 0) + 1;
    }
    return counts;
  }, [products]);

  // Satuan yang tersedia diambil dari data katalog, diurutkan dari yang paling sering dipakai.
  const unitOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const product of products) {
      counts.set(product.unit, (counts.get(product.unit) ?? 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "id"))
      .map(([unit]) => unit);
  }, [products]);

  function startPriceEdit(product: Product) {
    setEditingPriceId(product.id);
    setPriceDraft(String(product.price || ""));
  }

  async function commitPrice(product: Product) {
    const parsed = Number.parseInt(priceDraft.replace(/[^\d]/g, ""), 10);
    if (!Number.isFinite(parsed) || parsed < 0) {
      toast("Harga tidak valid.", "error");
      return;
    }
    if (parsed === product.price) {
      setEditingPriceId(null);
      return;
    }

    setSavingPriceId(product.id);
    try {
      const response = await fetch(`/api/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ price: parsed }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Gagal menyimpan harga.");
      setProducts((current) =>
        current.map((item) => (item.id === product.id ? data.product : item))
      );
      toast(`Harga ${product.name} diperbarui ke ${formatRupiah(parsed)}.`);
      setEditingPriceId(null);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Gagal menyimpan harga.", "error");
    } finally {
      setSavingPriceId(null);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/products/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Gagal menghapus barang.");
      toast("Barang dinonaktifkan dari katalog.");
      setDeleteTarget(null);
      await loadProducts();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Gagal menghapus barang.", "error");
    } finally {
      setDeleting(false);
    }
  }

  async function reactivate(product: Product) {
    try {
      const response = await fetch(`/api/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: true }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Gagal mengaktifkan barang.");
      toast(`${product.name} diaktifkan kembali.`);
      await loadProducts();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Gagal mengaktifkan barang.", "error");
    }
  }

  function handleAddToCart(product: Product) {
    addItem({ id: product.id, name: product.name, unit: product.unit, price: product.price, image: product.image }, 1);
    toast(`${product.name} ditambahkan ke keranjang.`);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-gold">
            <Leaf className="h-3.5 w-3.5" />
            Katalog Hidup
          </div>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-ivory sm:text-3xl">
            Katalog Produk
          </h1>
          <p className="mt-1 text-sm text-lavender">
            {isAdmin
              ? "Kelola harga, satuan, dan ketersediaan barang langsung dari tabel."
              : "Cek harga terkini dan tambahkan barang ke keranjang order."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <ThemeToggle className="hidden lg:inline-flex" />
          {isAdmin && (
            <>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-accent/20 bg-surface-card/85 px-3 py-2 text-xs font-medium text-lavender transition-colors duration-150 hover:border-accent/40 hover:text-champagne">
                <input
                  type="checkbox"
                  checked={showInactive}
                  onChange={(event) => setShowInactive(event.target.checked)}
                  className="h-3.5 w-3.5 accent-gold"
                />
                Tampilkan nonaktif
              </label>
              <button
                type="button"
                onClick={() => {
                  setEditingProduct(null);
                  setModalOpen(true);
                }}
                className="btn-primary"
              >
                <Plus className="h-4 w-4" />
                Tambah Barang Baru
              </button>
            </>
          )}
        </div>
      </div>

      {/* Ringkasan */}
      <div className="grid grid-cols-3 gap-2 sm:max-w-lg sm:gap-3">
        {[
          { label: "Barang aktif", value: stats.total, tone: "text-ivory" },
          { label: "Sudah ada harga", value: stats.priced, tone: "text-gold" },
          { label: "Belum diset", value: stats.unpriced, tone: "text-amber-400" },
        ].map((item, index) => (
          <div
            key={item.label}
            style={{ animationDelay: `${index * 50}ms` }}
            className="card card-lift anim-rise px-3 py-2.5 sm:px-4 sm:py-3"
          >
            <p className={cn("text-lg font-bold sm:text-xl", item.tone)}>{item.value}</p>
            <p className="text-[10px] font-medium leading-tight text-lavender sm:text-[11px]">
              {item.label}
            </p>
          </div>
        ))}
      </div>

      {/* Pencarian & filter */}
      <div className="card anim-rise p-3 sm:p-4" style={{ animationDelay: "90ms" }}>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-lavender/60" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari nama barang... contoh: bawang, tomat, beras"
            className="input pl-10 pr-10"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-lavender/60 hover:bg-aubergine hover:text-champagne"
              aria-label="Hapus pencarian"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
          {[ALL, ...CATEGORIES].map((item) => {
            const active = category === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                className={cn(
                  "shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-all duration-200",
                  active
                    ? "pill-active border-accent/70 bg-gradient-to-r from-gold to-forest-700 text-white"
                    : "border-gold/20 bg-midnight text-lavender hover:border-accent/50 hover:bg-panel-hover hover:text-champagne"
                )}
              >
                {item}
                <span
                  className={cn(
                    "ml-1.5 rounded-full px-1.5 py-0.5 text-[9px]",
                    active ? "bg-black/20 text-white" : "bg-aubergine text-lavender"
                  )}
                >
                  {categoryCounts[item] ?? 0}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-300/40 bg-red-50 px-4 py-3 text-sm text-red-400">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span className="flex-1">{error}</span>
          <button
            type="button"
            onClick={loadProducts}
            className="rounded-lg border border-red-300/40 px-2.5 py-1 text-xs font-semibold hover:bg-red-100"
          >
            Coba lagi
          </button>
        </div>
      )}

      {loading ? (
        <div className="card overflow-hidden">
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="flex animate-pulse items-center gap-4 border-b border-white/5 px-4 py-3.5 last:border-0"
            >
              <div className="h-8 w-8 rounded-lg bg-aubergine" />
              <div className="flex-1 space-y-1.5">
                <div className="h-3 w-1/3 rounded bg-aubergine" />
                <div className="h-2.5 w-1/5 rounded bg-aubergine" />
              </div>
              <div className="h-3 w-20 rounded bg-aubergine" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-aubergine text-lavender/60">
            <Package className="h-6 w-6" />
          </div>
          <p className="mt-4 text-sm font-semibold text-ivory">Barang tidak ditemukan</p>
          <p className="mt-1 max-w-xs text-xs text-lavender">
            Coba kata kunci lain atau ubah filter kategori untuk melihat barang lainnya.
          </p>
        </div>
      ) : (
        <>
          {/* Tabel desktop */}
          <div className="card anim-rise hidden overflow-hidden lg:block" style={{ animationDelay: "150ms" }}>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-accent/15 bg-table-head text-[10px] font-bold uppercase tracking-wider text-gold">
                    <th className="px-4 py-3 w-12 text-center">No</th>
                    <th className="px-4 py-3">Nama Barang</th>
                    <th className="px-4 py-3">Kategori</th>
                    <th className="px-4 py-3 text-center">Satuan</th>
                    <th className="px-4 py-3 text-right">Harga</th>
                    <th className="px-4 py-3 text-center">Status</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((product, index) => (
                    <ProductRow
                      key={product.id}
                      product={product}
                      index={index}
                      isAdmin={isAdmin}
                      editingPriceId={editingPriceId}
                      priceDraft={priceDraft}
                      savingPriceId={savingPriceId}
                      onStartEdit={(item) => {
                        startPriceEdit(item);
                      }}
                      onCancelEdit={() => setEditingPriceId(null)}
                      onDraftChange={setPriceDraft}
                      onCommit={commitPrice}
                      onAddToCart={handleAddToCart}
                      onEditProduct={(item) => {
                        setEditingProduct(item);
                        setModalOpen(true);
                      }}
                      onDelete={setDeleteTarget}
                      onReactivate={reactivate}
                    />
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between border-t border-accent/15 bg-table-head/70 px-4 py-2.5 text-[11px] text-lavender">
              <span>
                Menampilkan <strong className="text-ivory">{filtered.length}</strong> dari{" "}
                <strong className="text-ivory">{products.length}</strong> barang
              </span>
              {isAdmin && (
                <span className="text-[10px] text-lavender/60">
                  Klik harga untuk edit langsung &middot; Perubahan harga tercatat di audit log
                </span>
              )}
            </div>
          </div>

          {/* Kartu mobile */}
          <div className="grid gap-2.5 sm:grid-cols-2 lg:hidden">
            {filtered.map((product, index) => (
              <div
                key={product.id}
                style={{ animationDelay: `${Math.min(index, 10) * 35}ms` }}
                className={cn(
                  "card card-lift p-3.5 hover:bg-emerald-950/25",
                  product.isActive ? "anim-rise" : "opacity-60"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-start gap-3">
                    <ProductThumb
                      src={product.image}
                      alt={product.name}
                      className="h-12 w-12"
                      iconClassName="h-4 w-4"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ivory">
                        {product.name}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span className="badge border border-gold/15 bg-aubergine text-lavender">{product.category}</span>
                        <span className="text-[10px] font-medium text-lavender/60">
                          per {product.unit}
                        </span>
                        {!product.isActive && (
                          <span className="badge border border-gold/15 bg-panel-soft text-lavender">Nonaktif</span>
                        )}
                      </div>
                    </div>
                  </div>
                  {isAdmin && (
                    <div className="flex shrink-0 gap-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProduct(product);
                          setModalOpen(true);
                        }}
                        className="rounded-lg p-1.5 text-lavender/60 hover:bg-aubergine hover:text-champagne"
                        aria-label={`Edit ${product.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      {product.isActive ? (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(product)}
                          className="rounded-lg p-1.5 text-lavender/60 hover:bg-red-50 hover:text-red-600"
                          aria-label={`Nonaktifkan ${product.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => reactivate(product)}
                          className="rounded-lg p-1.5 text-lavender/60 hover:bg-aubergine hover:text-gold"
                          aria-label={`Aktifkan ${product.name}`}
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-3 flex items-end justify-between gap-2">
                  <div className="min-w-0">
                    {isAdmin && editingPriceId === product.id ? (
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min={0}
                          step={1000}
                          value={priceDraft}
                          autoFocus
                          onChange={(event) => setPriceDraft(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") commitPrice(product);
                            if (event.key === "Escape") setEditingPriceId(null);
                          }}
                          className="w-24 rounded-lg border border-gold/60 bg-inset px-2 py-1 text-right text-sm font-semibold text-gold outline-none ring-2 ring-gold/15"
                          aria-label={`Harga baru ${product.name}`}
                        />
                        <button
                          type="button"
                          onClick={() => commitPrice(product)}
                          disabled={savingPriceId === product.id}
                          className="rounded-md bg-gradient-to-r from-gold to-forest-700 p-1.5 text-white hover:brightness-110 disabled:opacity-50"
                          aria-label="Simpan harga"
                        >
                          {savingPriceId === product.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Check className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingPriceId(null)}
                          className="rounded-md p-1.5 text-lavender/60 hover:bg-aubergine"
                          aria-label="Batal"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : product.price > 0 ? (
                      <button
                        type="button"
                        disabled={!isAdmin}
                        onClick={() => isAdmin && startPriceEdit(product)}
                        className={cn(
                          "flex items-center gap-1.5 text-left text-base font-bold text-gold",
                          isAdmin && "rounded-lg hover:text-champagne"
                        )}
                      >
                        {formatRupiah(product.price)}
                        <span className="text-[10px] font-medium text-lavender/60">
                          /{product.unit}
                        </span>
                        {isAdmin && <Edit3 className="h-3 w-3 text-lavender/40" />}
                      </button>
                    ) : (
                      <span className="badge border border-amber-400/40 bg-amber-100 text-amber-400">
                        <AlertCircle className="h-3 w-3" />
                        Harga Belum Diset
                      </span>
                    )}
                  </div>
                  {product.price > 0 && product.isActive ? (
                    <button
                      type="button"
                      onClick={() => handleAddToCart(product)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-gradient-to-r from-gold to-forest-700 px-3 py-2 text-[11px] font-semibold text-white transition-all duration-150 hover:brightness-110 hover:shadow-[0_8px_22px_-10px_rgba(46,139,87,0.85)] active:scale-95"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Tambah
                    </button>
                  ) : (
                    <span className="text-[10px] font-medium text-amber-700">
                      {product.isActive ? "Menunggu admin" : "Nonaktif"}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {modalOpen && (
        <ProductModal
          product={editingProduct}
          units={unitOptions}
          onClose={() => {
            setModalOpen(false);
            setEditingProduct(null);
          }}
          onSaved={async () => {
            setModalOpen(false);
            setEditingProduct(null);
            await loadProducts();
          }}
          onError={(message) => toast(message, "error")}
          onSuccess={(message) => toast(message)}
        />
      )}

      {deleteTarget && (
        <ConfirmDeactivate
          product={deleteTarget}
          loading={deleting}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}

function ProductRow({
  product,
  index,
  isAdmin,
  editingPriceId,
  priceDraft,
  savingPriceId,
  onStartEdit,
  onCancelEdit,
  onDraftChange,
  onCommit,
  onAddToCart,
  onEditProduct,
  onDelete,
  onReactivate,
}: {
  product: Product;
  index: number;
  isAdmin: boolean;
  editingPriceId: string | null;
  priceDraft: string;
  savingPriceId: string | null;
  onStartEdit: (product: Product) => void;
  onCancelEdit: () => void;
  onDraftChange: (value: string) => void;
  onCommit: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onEditProduct: (product: Product) => void;
  onDelete: (product: Product) => void;
  onReactivate: (product: Product) => void;
}) {
  const isEditing = editingPriceId === product.id;
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [isEditing]);

  return (
    <tr
      style={product.isActive && index < 12 ? { animationDelay: `${index * 22}ms` } : undefined}
      className={cn(
        "border-b border-white/5 text-sm transition-colors duration-200 last:border-0 hover:bg-emerald-950/30",
        product.isActive
          ? index < 12 && "anim-fade"
          : "bg-panel-muted/60 opacity-60"
      )}
    >
      <td className="px-4 py-1.5 text-center text-[11px] text-lavender/60">{index + 1}</td>
      <td className="px-4 py-2.5">
        <div className="flex items-center gap-3">
          <ProductThumb
            src={product.image}
            alt={product.name}
            className="h-10 w-10"
            iconClassName="h-4 w-4"
          />
          <p className="font-medium text-ivory">{product.name}</p>
        </div>
      </td>
      <td className="px-4 py-2.5">
        <span className="badge border border-gold/15 bg-aubergine text-lavender">{product.category}</span>
      </td>
      <td className="px-4 py-2.5 text-center text-xs font-medium text-lavender">
        {product.unit}
      </td>
      <td className="px-4 py-1.5 text-right">
        {isEditing ? (
          <div className="flex items-center justify-end gap-1">
            <span className="text-[10px] text-lavender/60">Rp</span>
            <input
              ref={inputRef}
              type="number"
              min={0}
              step={1000}
              value={priceDraft}
              onChange={(event) => onDraftChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") onCommit(product);
                if (event.key === "Escape") onCancelEdit();
              }}
              className="w-28 rounded-lg border border-gold/60 bg-inset px-2 py-1 text-right text-sm font-semibold text-gold outline-none ring-2 ring-gold/15"
            />
            <button
              type="button"
              onClick={() => onCommit(product)}
              disabled={savingPriceId === product.id}
              className="rounded-md bg-gradient-to-r from-gold to-forest-700 p-1.5 text-white hover:brightness-110 disabled:opacity-50"
              aria-label="Simpan harga"
            >
              {savingPriceId === product.id ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="h-3.5 w-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={onCancelEdit}
              className="rounded-md p-1.5 text-lavender/60 hover:bg-aubergine"
              aria-label="Batal"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : product.price > 0 ? (
          <button
            type="button"
            disabled={!isAdmin}
            onClick={() => isAdmin && onStartEdit(product)}
            className={cn(
              "group inline-flex items-center gap-1.5 rounded-lg px-2 py-1 font-semibold text-gold transition",
              isAdmin && "hover:bg-aubergine hover:text-champagne"
            )}
            title={isAdmin ? "Klik untuk ubah harga" : undefined}
          >
            {formatRupiah(product.price)}
            {isAdmin && (
              <Edit3 className="h-3 w-3 text-lavender/40 transition group-hover:text-gold" />
            )}
          </button>
        ) : (
          <span className="badge border border-amber-400/40 bg-amber-100 text-amber-400">
            <AlertCircle className="h-3 w-3" />
            Harga Belum Diset
          </span>
        )}
      </td>
      <td className="px-4 py-2.5 text-center">
        {product.isActive ? (
          <span className="badge border border-gold/30 bg-success-surface text-champagne">Aktif</span>
        ) : (
          <span className="badge border border-gold/15 bg-panel-soft text-lavender">Nonaktif</span>
        )}
      </td>
      <td className="px-4 py-2.5">
        <div className="flex items-center justify-end gap-1">
          {product.price > 0 && product.isActive ? (
            <button
              type="button"
              onClick={() => onAddToCart(product)}
              className="inline-flex items-center gap-1 rounded-lg border border-gold/30 bg-success-surface px-2.5 py-1.5 text-[11px] font-semibold text-champagne transition-colors duration-150 hover:border-accent/60 hover:bg-emerald-950/60 hover:text-ivory hover:shadow-[0_6px_18px_-8px_rgba(46,139,87,0.7)] active:scale-[0.97]"
            >
              <ShoppingCart className="h-3 w-3" />
              Tambah ke Order
            </button>
          ) : (
            <span className="text-[10px] font-medium text-amber-700">
              {product.isActive ? "Menunggu harga" : "Nonaktif"}
            </span>
          )}
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => onEditProduct(product)}
                className="rounded-lg p-1.5 text-lavender/60 transition hover:bg-aubergine hover:text-champagne"
                aria-label={`Edit ${product.name}`}
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              {product.isActive ? (
                <button
                  type="button"
                  onClick={() => onDelete(product)}
                  className="rounded-lg p-1.5 text-lavender/60 transition hover:bg-red-50 hover:text-red-600"
                  aria-label={`Nonaktifkan ${product.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onReactivate(product)}
                  className="rounded-lg p-1.5 text-lavender/60 transition hover:bg-aubergine hover:text-gold"
                  aria-label={`Aktifkan ${product.name}`}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
            </>
          )}
        </div>
      </td>
    </tr>
  );
}

function ProductModal({
  product,
  units,
  onClose,
  onSaved,
  onError,
  onSuccess,
}: {
  product: Product | null;
  units: string[];
  onClose: () => void;
  onSaved: () => void;
  onError: (message: string) => void;
  onSuccess: (message: string) => void;
}) {
  const [name, setName] = useState(product?.name ?? "");
  const [category, setCategory] = useState(product?.category ?? CATEGORIES[0]);
  const [unit, setUnit] = useState(product?.unit ?? units[0] ?? "Kg");
  const [price, setPrice] = useState(product ? String(product.price) : "0");
  const [image, setImage] = useState(product?.image ?? "");
  const [isActive, setIsActive] = useState(product?.isActive ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  const unitChoices = useMemo(() => {
    const list = units.length > 0 ? units : UNITS;
    return product?.unit && !list.includes(product.unit) ? [product.unit, ...list] : list;
  }, [units, product]);

  useEffect(() => {
    nameRef.current?.focus();
  }, []);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError("Nama barang minimal 2 karakter.");
      return;
    }
    if (!unit.trim()) {
      setError("Satuan wajib diisi.");
      return;
    }
    const parsedPrice = Number.parseInt(price.replace(/[^\d]/g, ""), 10);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setError("Harga harus angka bulat tidak negatif.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(
        product ? `/api/products/${product.id}` : "/api/products",
        {
          method: product ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            category,
            unit: unit.trim(),
            price: parsedPrice,
            image: image.trim() || null,
            ...(product ? { isActive } : {}),
          }),
        }
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Gagal menyimpan barang.");
      onSuccess(product ? "Data barang berhasil diperbarui." : "Barang baru berhasil ditambahkan.");
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan barang.");
      onError(err instanceof Error ? err.message : "Gagal menyimpan barang.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="anim-fade fixed inset-0 z-[70] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="anim-pop max-h-[92vh] w-full overflow-y-auto rounded-t-2xl border border-gold/25 bg-midnight shadow-card sm:max-w-lg sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-gold/15 px-5 py-4">
          <div>
            <h2 className="text-base font-bold tracking-tight text-ivory">
              {product ? "Edit Barang" : "Tambah Barang Baru"}
            </h2>
            <p className="mt-0.5 text-xs text-lavender">
              {product ? "Perubahan harga akan tercatat di audit log." : "Lengkapi data barang untuk katalog."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-lavender/60 hover:bg-aubergine hover:text-champagne"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-5">
          <div>
            <label className="label" htmlFor="product-name">Nama Barang</label>
            <input
              id="product-name"
              ref={nameRef}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Contoh: Bawang putih kupas"
              className="input"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="product-category">Kategori</label>
              <div className="relative">
                <select
                  id="product-category"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  className="input appearance-none pr-9"
                >
                  {CATEGORIES.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-lavender/60" />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="product-unit">Satuan</label>
              <div className="relative">
                <select
                  id="product-unit"
                  value={unit}
                  onChange={(event) => setUnit(event.target.value)}
                  className="input appearance-none pr-9"
                  required
                >
                  {unitChoices.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-lavender/60" />
              </div>
            </div>
          </div>

          <div>
            <label className="label" htmlFor="product-price">Harga (Rp)</label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-lavender/60">
                Rp
              </span>
              <input
                id="product-price"
                type="number"
                min={0}
                step={1000}
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                className="input pl-9"
                required
              />
            </div>
            <p className="mt-1.5 text-[11px] text-lavender/60">
              Isi 0 jika harga belum ditentukan. Barang dengan harga 0 tidak bisa diorder.
            </p>
          </div>

          <div>
            <label className="label" htmlFor="product-image">
              Gambar <span className="font-normal normal-case text-lavender/60">(opsional)</span>
            </label>
            <input
              id="product-image"
              value={image}
              onChange={(event) => setImage(event.target.value)}
              placeholder="/katalog/nama-barang.jpg"
              className="input"
            />
            <p className="mt-1.5 text-[11px] text-lavender/60">
              Path gambar lokal, misalnya <code className="text-lavender">/katalog/tomat-merah.jpg</code>.
            </p>
          </div>

          {product && (
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-gold/25 px-3.5 py-3">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(event) => setIsActive(event.target.checked)}
                className="h-4 w-4 accent-gold"
              />
              <span className="text-sm font-medium text-ivory">Barang aktif di katalog</span>
            </label>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs font-medium text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">
              Batal
            </button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ConfirmDeactivate({
  product,
  loading,
  onCancel,
  onConfirm,
}: {
  product: Product;
  loading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="anim-fade fixed inset-0 z-[75] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="anim-pop w-full max-w-sm rounded-2xl border border-gold/25 bg-midnight p-5 shadow-card">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-amber-700">
          <Trash2 className="h-5 w-5" />
        </div>
        <h3 className="mt-3 text-base font-bold tracking-tight text-ivory">Nonaktifkan barang?</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-lavender">
          <strong className="text-ivory">{product.name}</strong> akan dihapus dari katalog
          aktif. Riwayat transaksi dan log harga tetap tersimpan. Anda bisa mengaktifkannya
          kembali kapan saja.
        </p>
        <div className="mt-5 flex gap-2">
          <button type="button" onClick={onCancel} className="btn-secondary flex-1">
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CircleSlash className="h-4 w-4" />}
            Nonaktifkan
          </button>
        </div>
      </div>
    </div>
  );
}
