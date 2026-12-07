# Dokumentasi Desain — Tactile Admin

> **Prinsip utama: MAXIMALISM IN EXPRESSION, MINIMALISM IN FRICTION.**
> Tampilan berani dan ekspresif, tetapi setiap interaksi tetap cepat, jelas, dan mudah.

---

## 1. Design Philosophy

Tactile Admin memadukan lima sumber inspirasi: *creative studio*, *modern SaaS dashboard*, *editorial graphic design*, *risograph print*, dan *playful tactile interface*.

Alasan pendekatan ini:

- Dashboard administrasi sering terasa dingin dan seragam. Karakter visual yang kuat membuat pengguna lebih mengingat dan menikmati produk.
- Elemen yang terasa "bisa disentuh" (tombol yang menekan, kartu yang terangkat) memberi umpan balik fisik yang jelas.
- Ekspresi hanya dipakai pada lapisan *dekoratif* dan *penanda*; area kerja (tabel, form, grafik) tetap tenang dan terbaca.

## 2. Design Direction

| Aspek | Arah |
|---|---|
| Bentuk | Rounded rectangle, lingkaran, blob, starburst, sticker miring |
| Garis | Outline tebal 2px berwarna Ink pada elemen utama |
| Bayangan | Hard-edge offset + soft shadow berlapis |
| Warna | Color blocking pastel di atas krem hangat |
| Tekstur | Grain kertas halus, titik halftone ala risograph |
| Gerak | Ringan: translasi kecil, bounce singkat, hanya `transform` dan `opacity` |

## 3. Visual Identity

- **Logo**: kotak membulat koral dengan bintang, sedikit miring (−4°) seperti stiker.
- **Judul halaman**: Archivo Black huruf kapital dengan garis bergelombang koral.
- **Judul banner**: efek *misregistration* — `text-shadow: 3px 3px 0 butter` meniru tinta risograph yang tidak pas.
- **Dekorasi**: stiker, starburst berputar lambat, doodle SVG. Selalu `aria-hidden` bila hanya hiasan.

## 4. Color Palette

| Token | Hex | Penggunaan |
|---|---|---|
| `--tm-coral` | `#F0645B` | Aksi utama, penanda aktif, seri utama chart |
| `--tm-navy` | `#182B4D` | Sidebar, tombol sekunder, penekanan |
| `--tm-cream` | `#F7F3EB` | Latar utama |
| `--tm-paper` | `#FFFEFA` | Latar kartu |
| `--tm-butter` | `#F5D76E` | Highlight, notifikasi, header tabel/modal |
| `--tm-pink` | `#F4B5C5` | Kartu dekoratif |
| `--tm-mint` | `#A9D8BD` | Informasi positif |
| `--tm-sky` | `#A9CDE0` | Informasi sekunder |
| `--tm-ink` | `#242321` | Teks utama, border |
| `--tm-gray` | `#8B8984` | Elemen dekoratif tidak berisi teks |

**Token semantik** (berubah saat dark mode): `--color-primary`, `--color-background`, `--color-surface`, `--color-text`, `--color-muted`, `--color-line`, `--color-shadow`.

**Catatan kontras (WCAG AA):**

- Teks pada koral memakai **Ink** (≈ 4,9:1), bukan putih (≈ 3,2:1 — tidak lolos).
- Muted Gray `#8B8984` hanya ≈ 3,1:1 di atas krem sehingga tidak dipakai untuk teks; teks sekunder memakai `--color-muted: #66645F`.
- Teks pada kartu pastel selalu Ink (`--color-on-pastel`) di kedua tema.

## 5. Typography System

| Peran | Font | Contoh |
|---|---|---|
| Display | Archivo Black | Judul halaman, banner, modal |
| Heading | Space Grotesk 500/700 | Judul kartu, label, tombol |
| Body | DM Sans 400/500/700 | Paragraf, input |
| Numerik | Space Grotesk (`font-variant-numeric: tabular-nums`) | Statistik, harga |

Skala: `--fs-xs .75rem` · `--fs-sm .875rem` · `--fs-md 1rem` · `--fs-lg 1.125rem` · `--fs-xl 1.375rem` · `--fs-2xl` · `--fs-3xl` · `--fs-display` (tiga terakhir memakai `clamp()` sehingga responsif).

Aturan: huruf kapital hanya untuk judul display, label kecil (*eyebrow*), dan header tabel. Paragraf tidak pernah kapital.

## 6. Spacing System

`--spacing-xs 4` · `sm 8` · `md 16` · `lg 24` · `xl 32` · `2xl 48` (px). Jarak antar kartu memakai gutter Bootstrap `g-3` (16px); padding kartu `--spacing-lg`.

## 7. Border Radius

`--radius-sm 8px` (input kecil, tombol kecil) · `--radius-md 14px` (tombol, input, dropdown) · `--radius-lg 20px` (kartu, modal) · `--radius-xl 28px` (banner) · `--radius-pill` (badge, tab) · `--radius-blob` (bentuk organik dekoratif). Bentuk miring-asimetris (`10px 18px`) khusus untuk sticker.

## 8. Shadow System

| Token | Nilai | Kegunaan |
|---|---|---|
| `--shadow-soft` | `0 4px 16px …/.06` | Elemen mengambang ringan |
| `--shadow-hard` | `5px 5px 0 …/.12` | Offset keras lembut |
| `--shadow-layered` | inset highlight + soft + hard | Kartu standar |
| `--shadow-ink` / `--color-shadow-strong` | offset penuh warna Ink | Kartu berwarna, tombol, stat card |

Jangan menumpuk semua efek pada satu elemen: kartu standar memakai `layered`, elemen penekanan memakai bayangan Ink.

## 9. Iconography

Bootstrap Icons (varian *fill* untuk navigasi dan penanda utama). Aturan:

- Ikon dekoratif: `aria-hidden="true"`.
- Tombol hanya-ikon: wajib `aria-label`.
- Status selalu memakai ikon **dan** teks (jangan hanya warna).

## 10. Illustration Guidelines

Ilustrasi ada di `assets/illustrations/` (SVG, outline Ink 3px, isian pastel dari palet). Dipakai pada: banner sambutan, *empty state*, kartu promosi. Ilustrasi tidak boleh menutupi data, selalu `alt=""` bila dekoratif atau `alt` deskriptif bila bermakna.

## 11. Layout Guidelines

- Shell: sidebar (268px / 88px saat ringkas) + area utama dengan topbar *sticky*.
- Konten memakai grid Bootstrap 12 kolom; lebar maksimum 1640px.
- Setiap halaman: eyebrow → judul → deskripsi → aksi, lalu konten.
- Urutan visual: ringkasan (statistik) → grafik → tabel → widget pendukung.

## 12. Responsive Breakpoints

| Rentang | Perilaku |
|---|---|
| < 576px (mobile) | Sidebar menjadi offcanvas; pencarian turun ke baris sendiri; tabel menjadi kartu bertumpuk; tombol aksi memenuhi lebar |
| 576–767px | Grid statistik 2 kolom; padding lebih lega |
| 768–991px (tablet) | Banner dua kolom; breadcrumb penuh |
| 992–1439px (laptop) | Sidebar tetap tampil; inbox dua panel |
| ≥ 1440px (desktop) | Padding konten diperlebar; chart lebih tinggi |

Pendekatan mobile-first: gaya dasar untuk layar kecil, `min-width` untuk penambahan.

## 13. Component Design Rules

- **Tombol**: border Ink 2px + bayangan offset. *Hover*: bergeser −1px dan bayangan membesar. *Active*: bergeser +3px, bayangan hilang (terasa ditekan). Target sentuh minimal 44px.
- **Kartu**: `tm-card` standar; varian warna `--butter/pink/mint/sky/coral/navy`; `--interactive` untuk yang dapat diklik.
- **Stat card**: satu warna per kartu, ikon miring, angka Space Grotesk, tren (ikon + tanda + persen), sparkline SVG.
- **Form**: border 2px, bayangan offset kecil; fokus = cincin Butter + border koral; pesan kesalahan diawali ikon ⚠.
- **Tabel**: header Butter + teks Ink; baris *hover* tint Butter; sort lewat `<button>` di dalam `<th>` dengan `aria-sort`.
- **Badge status**: selalu ikon + teks, latar pastel, border Ink.
- **Modal**: header berwarna sesuai konteks (Butter bawaan, Koral untuk hapus), judul Archivo Black.
- **Toast**: stack kanan-bawah, ikon berwarna, bar hitung mundur; `role="alert"` hanya untuk kesalahan.

Prefix kelas custom: `tm-` (menghindari tabrakan dengan Bootstrap).

## 14. Interaction Guidelines

- Setiap aksi memberi umpan balik: toast, perubahan state tombol, atau pembaruan data langsung.
- Aksi destruktif **selalu** melalui modal konfirmasi.
- Animasi: 120ms (mikro), 220ms (standar), 380ms (masuk modal/halaman). Hanya `transform` dan `opacity`.
- Pintasan: `/` cari, `Alt+N` pesanan baru, `Alt+P` produk baru, `Alt+T` tema, `Alt+B` sidebar, `?` bantuan.
- Menu konteks (klik kanan baris tabel) tersedia sebagai pelengkap, bukan satu-satunya jalur.

## 15. Accessibility Guidelines

- Skip link "Lewati ke konten utama".
- Indikator fokus 3px (`--color-focus`: navy di terang, butter di gelap).
- Semua input memiliki `<label>` (kasat mata atau `visually-hidden`).
- Modal: Escape menutup, fokus dikunci dan dikembalikan (Bootstrap).
- Navigasi sidebar mendukung ↑ ↓ Home End.
- Chart memiliki `role="img"` + `aria-label` ringkasan.
- Status tidak hanya bergantung pada warna.
- `prefers-reduced-motion` dihormati; ada juga saklar "Kurangi animasi" di Pengaturan.
- Wilayah live (`aria-live`) untuk hasil tabel, toast, dan pesan.

## 16. Dark Mode Guidelines

Dark mode hanya mengganti token semantik di `css/dark.css` (atribut `data-theme="dark"` dan `data-bs-theme="dark"` pada `<html>`).

- Latar menjadi navy gelap `#0F1626`, kartu `#18223A`, teks krem `#F4EFE4`.
- Kartu pastel **tetap pastel** dengan teks Ink — identitas warna terjaga.
- Garis menjadi krem transparan; bayangan menjadi hitam pekat.
- Chart: seri sekunder berpindah dari navy ke sky agar kontras.
- Grain kertas diturunkan opasitasnya.

Preferensi tersimpan di `localStorage` dan diterapkan sebelum render untuk mencegah kedipan.

## 17. Do's and Don'ts

**Do**

- Gunakan warna sebagai *blok*, satu warna dominan per kartu.
- Pasangkan ikon dengan teks pada status.
- Pertahankan ruang kosong di sekitar elemen dekoratif.
- Gunakan variabel CSS, bukan nilai heksadesimal langsung.

**Don't**

- Jangan menerapkan semua efek (grain + shadow + miring + halftone) pada satu elemen.
- Jangan memakai teks putih di atas koral atau pastel.
- Jangan menaruh ilustrasi di atas data atau input.
- Jangan membuat tombol dekoratif tanpa fungsi.
- Jangan menganimasikan properti layout (`width`, `top`, `margin`).
