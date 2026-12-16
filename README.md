# RUCOLA FOOD SUPLIER — Sistem Operasional & Penjualan

Aplikasi web fullstack untuk mengelola katalog harga, order pelanggan, nota PDF, riwayat transaksi, dan dashboard keuangan **RUCOLA FOOD SUPLIER** (Bedugul - Denpasar | Telp: 0815-2939-2014).

## Tech Stack

- **Next.js 14 (App Router) + TypeScript**
- **Tailwind CSS + Lucide React** — tema *Luxury Dark Mode* berbasis warna logo: obsidian/charcoal, **Deep Forest Green**, dan silver/ivory, mobile-first
- **Tipografi** — `Playfair Display` untuk judul/brand/KPI dan `Plus Jakarta Sans` untuk teks, tabel, serta angka (tabular-nums)
- **Logo** — `public/logo-rucola.png` (utama), `public/logo-mark.png` (sidebar/login), `app/icon.png` (favicon)
- **PostgreSQL (Neon) + Prisma ORM** — database hosted yang siap untuk Vercel/serverless
- **JWT HttpOnly Cookie + RBAC** — 3 peran (Admin, Staff, Pelanggan), validasi di middleware, halaman, dan API route
- **jsPDF + jspdf-autotable** — nota/invoice PDF
- **Recharts** — dashboard keuangan otomatis

## Cara Menjalankan

```bash
# 1. Install dependency
npm install

# 2. Salin .env.example menjadi .env, lalu isi URL Neon/Postgres:
#    DATABASE_URL          = URL pooled (runtime)
#    DATABASE_URL_UNPOOLED = URL langsung (migrasi)
#    JWT_SECRET            = string acak yang kuat

# 3. Terapkan migrasi database
npm run db:migrate

# 4. Isi akun default + 122 produk katalog
npm run db:seed

# 5. Jalankan
npm run dev
```

Buka **http://localhost:3000**.

> Jika `npm` di PowerShell terblokir execution policy, gunakan `npm.cmd install`, `npm.cmd run dev`, dan seterusnya.

### Reset database

```bash
npm run db:reset
```

Perintah ini menghapus tabel di database yang sedang aktif, membuat ulang tabel, lalu menjalankan seed produk & akun default. **Hati-hati:** pada Neon, perintah ini akan menghapus data database remote yang ditunjuk `.env`.

## Akun Default

| Role  | Email             | Password  |
|-------|-------------------|-----------|
| Admin | `admin@rucola.com`| `admin123` |
| Staff | `staff@rucola.com`| `staff123` |
| Pelanggan | `pelanggan@rucola.com` | `pelanggan123` |

Halaman login menyediakan satu dropdown akun demo (**Admin**, **Staff**, **Pelanggan**) di bawah kolom password untuk masuk cepat, plus tautan **Daftar sebagai pelanggan** untuk registrasi mandiri di `/register`.

## Hak Akses

| Fitur | ADMIN | STAFF | PELANGGAN |
|---|---|---|---|
| Katalog (lihat, cari, filter) | ✅ | ✅ | ✅ |
| Tambah barang / edit harga / ubah satuan / nonaktifkan barang | ✅ | ❌ (403) | ❌ (403) |
| Buat order & cetak PDF (untuk pelanggan lain) | ✅ | ✅ | ❌ |
| Buat pesanan sendiri (nama & alamat dari profil) | — | — | ✅ |
| Riwayat semua transaksi & cetak ulang PDF | ✅ | ✅ | ❌ (dialihkan) |
| Pesanan Saya (riwayat + nota milik sendiri) | ❌ (dialihkan) | ❌ (dialihkan) | ✅ |
| Profil Saya (nama, WhatsApp, alamat, password) | ❌ | ❌ | ✅ |
| Tandai transaksi LUNAS | ✅ | ❌ (403) | ❌ (403) |
| Ajukan pembatalan pesanan (dengan alasan) | — | — | ✅ (hanya pesanan sendiri) |
| Konfirmasi / tolak permintaan pembatalan | ✅ | ❌ (403) | ❌ (403) |
| Hapus riwayat transaksi | ✅ | ❌ | ❌ (403) |
| Dashboard keuangan & export CSV | ✅ | ❌ (redirect) | ❌ (redirect) |

Kontrol diterapkan berlapis:

1. **Middleware** — redirect halaman & blokir API sesuai peran (dashboard/export/transaksi khusus internal, katalog read-only, pesanan khusus pelanggan).
2. **API Route** — `requireApiAdmin()`, `requireApiStaff()`, `requireApiCustomer()` mengembalikan HTTP `403 Forbidden`.
3. **UI** — tombol edit/tambah/hapus disembunyikan untuk Staff; menu Pelanggan hanya menampilkan Katalog, Buat Pesanan, dan Pesanan Saya. Tombol pembatalan hanya muncul pada pesanan milik pelanggan yang masih aktif/ditolak; konfirmasi pembatalan hanya tersedia untuk Admin.

Pesanan yang dibuat pelanggan otomatis tersimpan dengan `customerId` miliknya, nama/alamat dari profil, diskon `0`, dan status **Belum Lunas** sampai Admin mengonfirmasi. Ongkir pelanggan dihitung otomatis di server dari kabupaten/kota tujuan dan tarif zonasi (tidak dapat diubah dari browser). API `/api/orders` juga memfilter daftar agar pelanggan hanya melihat pesanannya sendiri.

Setiap perubahan harga (termasuk harga awal > 0) otomatis dicatat ke tabel `PriceLog` beserta nama admin yang mengubah.

## Fitur

### Katalog (`/katalog`)
- Setiap barang punya foto lokal di `public/katalog/<slug>.jpg` (700×700 JPG).
- Pencarian real-time + filter 5 kategori + filter barang nonaktif (admin).
- Badge kuning **Harga Belum Diset** untuk harga `0`.
- Admin: inline edit harga (klik harga → ketik → Enter/Simpan), tambah barang, edit detail, nonaktifkan/aktifkan.
- Admin dapat mengisi path foto barang lewat field **Gambar** di modal tambah/edit barang.
- Semua user: tombol **Tambah ke Order** untuk barang berharga > 0.

### Order (`/order`)
- Layout 2 kolom desktop, tab Produk/Keranjang di mobile.
- Kuantitas desimal (`0.5`, `1.25`, `2.5`) maupun bulat.
- **Staff/Admin**: input pelanggan, alamat, tanggal kirim, metode bayar, status bayar, diskon, ongkir.
- **Pelanggan**: nama & alamat otomatis dari profil (read-only), tapi bisa diubah langsung lewat tombol **Ubah alamat** di kartu "Dikirim ke" (tersimpan ke profil) atau lewat halaman **Profil Saya**. Tanpa input diskon/status — selalu **Belum Lunas**.
- **Kabupaten/Kota Tujuan**: dropdown 9 kabupaten/kota se-Bali (Zona 1–4). Admin mendapat isian ongkir otomatis dari tarif reguler zona dan tetap bisa menyesuaikannya manual (mis. tarif partai/dus); pelanggan mendapat ongkir otomatis yang dihitung server. Total belanja langsung mencakup ongkir, dan gratis ongkir berlaku saat subtotal mencapai batas zona.
- Simpan transaksi → invoice `INV-RCL-YYYYMMDD-XXX` → PDF otomatis terunduh. Kabupaten/kota tujuan ikut tercetak di nota, detail transaksi, dan pesan WhatsApp.
- Modal sukses: **Download Ulang PDF** dan **Kirim ke WhatsApp**.
- Harga & nama barang disimpan sebagai **snapshot** di `OrderItem`; server selalu memakai harga katalog terkini saat transaksi (anti-tamper).

| Zona | Kabupaten/Kota | Reguler (≤20 kg) | Partai/Dus (20–100 kg) | Gratis Ongkir |
|---|---|---|---|---|
| 1 (Inti) | Kota Denpasar, Kabupaten Badung | Gratis | Gratis | Tanpa minimum |
| 2 (Berbatasan) | Kabupaten Gianyar, Kabupaten Tabanan | Rp20.000 | Rp50.000 | Subtotal ≥ Rp750.000 |
| 3 (Menengah) | Kabupaten Klungkung, Kabupaten Bangli | Rp35.000 | Rp85.000 | Subtotal ≥ Rp1.250.000 |
| 4 (Jauh) | Kabupaten Karangasem, Buleleng, Jembrana | Rp65.000 | Rp150.000–Rp185.000 | Subtotal ≥ Rp2.000.000 |

Tarif reguler dipakai untuk perhitungan otomatis; tarif partai/dus ditampilkan sebagai acuan dan dapat diisi manual oleh Admin.

### Pesanan Saya (`/pesanan`, Pelanggan)
- Ringkasan jumlah pesanan tampil, nilai belanja, dan total belum lunas mengikuti filter.
- Filter ala arsip: pencarian nomor invoice, rentang tanggal **Dari–Sampai**, tombol cepat **Hari ini / 7 hari / 30 hari / Bulan ini**, filter status, dan **Reset**.
- Tabel pesanan (desktop) dengan kolom invoice/tanggal, tanggal kirim, total, metode, status, dan aksi; baris bisa di-expand untuk detail item, diskon/ongkir, alamat, dan grand total.
- Di layar kecil, filter yang sama tampil di atas kartu pesanan.
- **Cetak Nota** (PDF) dan **Kirim ke RUCOLA** (WhatsApp) untuk setiap pesanan.
- **Ajukan pembatalan**: pelanggan menulis alasan (minimal 5 karakter). Status menjadi **Menunggu Konfirmasi** (biru) sampai Admin meninjaunya; setelah disetujui status berubah menjadi **Dibatalkan** (merah) dan pesanan tetap tersimpan di riwayat. Permintaan yang ditolak mengembalikan pesanan ke status aktif dan boleh diajukan ulang.

### Profil Saya (`/profil`, Pelanggan)
- Ubah **nama usaha**, **No. WhatsApp**, dan **alamat pengiriman** (dipakai otomatis saat membuat pesanan & tercetak di nota).
- Ubah password (wajib isi password saat ini); email bersifat tetap.
- Sesi (cookie JWT) diterbitkan ulang otomatis setelah menyimpan, sehingga nama baru langsung tampil di sidebar.
- Endpoint: `PATCH /api/auth/profile`.

### Registrasi (`/register`)
- Pendaftaran mandiri; akun baru selalu berperan **CUSTOMER**.
- Field: nama usaha/nama, email, WhatsApp, alamat kirim, password + konfirmasi.
- Setelah daftar, sesi langsung aktif dan pengguna diarahkan ke **Pesanan Saya**.
- Email duplikat ditolak (`409`), validasi password minimal 6 karakter (`400`).

### Riwayat Transaksi (`/transaksi`, Admin & Staff)
- Filter tanggal, status, pencarian invoice/pelanggan, quick range.
- Detail item dapat dibuka per transaksi.
- Cetak ulang PDF kapan saja; Admin dapat menandai **LUNAS** dengan satu klik.
- Permintaan pembatalan pelanggan muncul sebagai badge **Menunggu Konfirmasi**. Tombol **Tinjau** membuka modal konfirmasi yang menampilkan **alasan pembatalan** di kotak khusus, lalu Admin memilih **Ya, Batalkan** (status jadi **Dibatalkan** merah) atau **Tolak**. Pesanan yang dibatalkan tidak dapat ditandai LUNAS dan tidak dihitung sebagai omzet/piutang, tetapi barisnya tetap ada di riwayat.

### Dashboard (`/dashboard`, Admin)
- KPI: Omzet Hari Ini, Omzet Bulan Ini, Total Transaksi, Total Piutang. Pesanan berstatus **Dibatalkan** dikecualikan dari omzet, piutang, tren grafik, dan produk terlaris; **Total Transaksi** tetap menghitung seluruh riwayat.
- Grafik tren dengan dropdown periode **1 Minggu / 1 Bulan / 1 Tahun** (Recharts). Tren 1 tahun dikelompokkan per bulan.
- Top 10 produk terlaris berdasarkan pendapatan & kuantitas.
- Log perubahan harga terbaru.
- Export laporan: satu tombol **Cetak PDF** di kartu Export Laporan sesuai rentang tanggal. Isinya laporan rinci bergaya nota/invoice: nomor invoice, nama pelanggan, tanggal transaksi, rincian barang, ongkir, total per transaksi, **total omzet periode**, dan tanda tangan **Dicetak oleh** (nama pengguna yang mencetak). Laporan dibuka dalam pratinjau sebelum diunduh.

## Tema (Dark / Light)

- **Dark Mode** adalah tema default dan mempertahankan palet awal.
- Tombol switch **Matahari/Bulan** tersedia di header kanan atas halaman dashboard (desktop) dan header aplikasi (mobile).
- Preferensi disimpan di `localStorage` dengan key `rucola_theme` (`dark` / `light`).
- Light Mode memakai latar `#F8FAFC`, kartu putih `#FFFFFF` dengan border `#E2E8F0`, teks utama `#0F172A`, teks sekunder `#64748B`, serta aksen emerald yang disesuaikan kontrasnya.
- Tema hanya diterapkan pada layout dashboard; halaman login/register tetap memakai tema gelap.

## Animasi & Motion

Semua animasi memakai opacity + transform (tanpa filter berat) agar tetap halus di perangkat rendah, dan otomatis nonaktif saat pengguna memilih *reduced motion*.

- `app/(app)/template.tsx` → transisi masuk setiap perpindahan menu (`.page-enter`).
- `/login` → splash intro ±2 detik (logo daun, wordmark, progress bar) yang tampil setiap kali halaman dimuat atau di-refresh; header dan kartu login menyusul dengan stagger. `?preview=1` dan *reduced motion* melewati intro.
- Utility di `app/globals.css`: `.anim-rise` (kartu masuk + stagger lewat `animationDelay`), `.anim-fade` (baris daftar), `.anim-pop` (modal), `.bar-grow` (batang progress), `.card-lift` (angkat halus saat hover).
- Sidebar & bottom-nav: indikator menu aktif meluncur antar item (framer-motion `layoutId`).

## Pratinjau Mobile

```bash
npm run mobile:preview   # butuh server `npm run start` aktif
```

Skrip `scripts/mobile-audit.mjs` membuka 9 halaman (`/login`, `/register`, `/dashboard`, `/katalog`, `/order`, `/transaksi`, `/pesanan`, `/profil`, `/mockup`) pada viewport **390 × 844 @2x**, lalu:

- memeriksa otomatis: overflow horizontal, elemen keluar layar, teks kena elipsis, kotak yang memotong konten, dan konten yang tertutup bottom-nav;
- menyimpan screenshot per halaman + 2 rangkuman (`mobile-all-pages.png`, `mobile-all-pages-detail.png`) ke folder `mobile-preview/`.

## Nota PDF

Semua nota dan laporan PDF dibuka dalam **modal pratinjau** terlebih dahulu; file baru diunduh setelah tombol **Unduh PDF** ditekan.

Kop resmi memuat **RUCOLA FOOD SUPLIER**, **Bedugul - Denpasar | Telp: 0815-2939-2014**, nomor invoice, tanggal, data pelanggan, kabupaten/kota tujuan, rincian barang (No, Item, Qty, Satuan, Harga, Subtotal), diskon/ongkir, **GRAND TOTAL**, status pembayaran (atau pill **DIBATALKAN** merah untuk pesanan yang dibatalkan), serta kolom tanda tangan Penerima & Pengirim.

## Struktur Penting

```
app/
  (app)/dashboard|katalog|order|transaksi|pesanan|profil # halaman terproteksi (RBAC)
  login/ register/                           # halaman login & pendaftaran pelanggan
  mockup/                                    # showcase mockup (publik)
  api/auth|products|orders|dashboard|export  # API routes
components/                                 # UI client components
lib/                                        # auth, roles, prisma, PDF, zonasi ongkir, utils
prisma/schema.prisma                        # 5 model + relasi (Order→User pelanggan)
prisma/seed.ts                              # akun + 122 produk + pesanan pelanggan demo
public/katalog/                             # 122 foto barang (700×700 JPG)
middleware.ts                               # RBAC & session guard
```

## Deploy Vercel

1. Buat database **Neon Postgres** (atau Postgres hosted lain).
2. Di Vercel Project Settings → Environment Variables, tambahkan:
   - `DATABASE_URL` — connection string **pooled** Neon.
   - `DATABASE_URL_UNPOOLED` — connection string **langsung/non-pooling** Neon, dipakai `prisma migrate deploy`.
   - `JWT_SECRET` — string acak kuat.
3. Deploy. Script `vercel-build` otomatis menjalankan `prisma generate`, `prisma migrate deploy`, lalu `next build`.
4. Seed akun/produk satu kali ke database Neon dari mesin lokal:
   ```bash
   npm run db:seed
   ```
   Pastikan `.env`/environment lokal menunjuk ke database Neon yang sama.

## Catatan Produksi

- Ganti `JWT_SECRET` dengan string acak kuat sebelum deploy; jangan commit `.env`.
- Gunakan HTTPS agar cookie `secure` bekerja (cookie otomatis `secure` saat `NODE_ENV=production`).
- Database sudah hosted di Neon sehingga aman untuk serverless/Vercel; tidak ada lagi file SQLite yang perlu di-backup.
- Untuk pengembangan lokal yang terisolasi, gunakan Neon branch/database terpisah agar data produksi tidak tercampur.
- Perintah produksi mandiri: `npm run build` lalu `npm run start`.

### Jumlah produk
Seed berisi seluruh daftar katalog yang diberikan. Daftar tersebut berisi **121 item unik**, sehingga ditambahkan 1 item pelengkap (`Sawi hijau / caisim`, harga 0) agar genap **122 produk** sesuai spesifikasi. Item ini dapat dinonaktifkan/dihapus dari UI katalog jika tidak diperlukan.
