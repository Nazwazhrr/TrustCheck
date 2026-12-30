# TrustCheck — Sistem Desain Final v6 (`Slate Cobalt Trust`)

> **Acuan Tunggal Tim Frontend** untuk seluruh halaman TrustCheck (`/`, `/reports`, `/moderation`, `/history`, `/login`, `/privacy`).  
> **Gaya Terkunci:** **Slate Cobalt Trust × Story Band Rhythm** *(mengadaptasi ritme pita warna bergantian, kartu taktil manusiawi, tipografi geometris ramah, dan keterbacaan bersih yang sudah diimplementasikan pada Halaman Utama `/`)*.  
> **Aturan Permukaan:** Warna **solid bersih & tegas** — **tanpa glassmorphism buram** (kecuali blur ringan `bg-[#f8fafc]/95 backdrop-blur-sm` pada header sticky), **tanpa border hitam tebal** (gunakan `border-[#1e293b]/10` + bayangan lembut), dan **tanpa sorotan teks pelangi** di anatomi pesan.

---

## 1. Token Warna Resmi (`src/app/globals.css` & Komponen Aktual)

| Peran / Token | Hex / Nilai | Pemakaian Nyata di UI |
| :--- | :--- | :--- |
| **Kanvas Utama** | `#F8FAFC` | Latar Hero, Band Hasil Bedah, Band Bento Aksi, Banner Arsip, Header sticky |
| **Pita Sekunder (Icy Mist)** | `#E8EEF5` | Latar Band *Cara Kerjanya*, Band *Cek Bukti*, kartu *Penyelamatan cepat*, pill chip tidak aktif, kotak `Anatomi Bukti Pesan` |
| **Hover Mist / Sorotan Teks** | `#D9E3F0` | Status hover tombol `#E8EEF5` & highlight netral untuk frasa tekanan urgensi/uang |
| **Surface Kartu Bersih** | `#FFFFFF` | Kartu Polaroid, 3 kartu kipas *Cara Kerjanya*, floating stat pill `94/100`, kotak form input, Banner Arsip |
| **Brand Ink Utama (Deep Slate)** | `#1E293B` (hover `#334155`) | Headline, teks primer, CTA primer, ombak pemisah Hero, Band Polaroid penuh, kartu kiri *Rencana & Jejak AI Agent*, Footer 3 kolom |
| **Aksen Aksi (Cobalt Blue)** | `#3B66D4` (hover `#2D54B8`) | Kartu *Human-in-the-Loop* (`Laporkan atau tandai aman`), label `02 · AI Agent` & `HITL`, badge aktif `User` |
| **Teks Sekunder / Muted** | `#64748B` | Subjudul, deskripsi langkah, metadata, label form |
| **Darurat / Peringatan** | `#D92D20` (hover `#B42318`) | Tab *Darurat 5 Mnt*, checkbox *"Sudah terlanjur klik/transfer"*, hotline bank & tombol *Catat Aktivasi Darurat* |
| **Border Halus** | `border-[#1e293b]/10` (`rgba(30, 41, 59, 0.10)`) | Bingkai tipis seluruh kartu, pemisah header/divider tanpa kesan kaku |

---

## 2. Tipografi & Komponen Global (`src/app/layout.tsx`)

### 2.1 Tiga Keluarga Font Resmi
1. **Heading / Display & Wordmark (`.font-heading`):** **`Plus Jakarta Sans`** (`weight: 600, 700, 800`)
   - H1 Hero: `clamp(40px, 5vw, 68px)`, `font-extrabold`, `leading-[1.03]`, `tracking-[-0.035em]`.
   - H2 Section: `32px–44px`, `font-extrabold`, `leading-[1.08]`, `tracking-[-0.03em]`.
   - H3 Kartu Bento / Subbagian: `18px–28px`, `font-bold` / `font-extrabold`.
2. **Body & UI (`.font-sans`):** **`Inter`** (`weight: 400, 500, 600, 700`), `14px–17px`, `leading-[1.55–1.65]`.
3. **Teknis / Forensik (`.font-mono`):** **`JetBrains Mono`** (`weight: 400, 500`, `.tabular` `tabular-nums`) — dipakai untuk ekstensi `.apk`, target tersamar, tag `Risk Floor ≥75`, `[DIISOLASI]`, nama tool SSE (`deterministic_extractor()`), durasi `ms`, dan kotak draf laporan IASC OJK.

### 2.2 Global Header (`TrustCheckNavbar`) & Footer (`TrustCheckFooter`)
- **Navbar (`h-[76px]`, `max-w-[1280px] px-5 sm:px-10`):**
  - **Kiri:** Logo pin-shield SVG `#1E293B` + wordmark `TrustCheck` (`Plus Jakarta Sans 800`, `21px`).
  - **Tengah (Desktop ≥ 768px):** 4 tautan (`Periksa`, `Laporan`, `Riwayat`, `Moderasi` + badge bulat angka antrean). Item aktif memakai pill `bg-[#e8eef5] font-semibold text-[#1e293b]`.
  - **Kanan:** *Segmented toggle* `Tamu | User` (`bg-[#e8eef5] p-1 rounded-full`) + tombol pill **`Coba Demo`** (`bg-[#1e293b] text-white rounded-full min-h-[42px]`) yang membuka dropdown (`Demo User`, `Demo Moderator`, `Login / Daftar → /login`). Mobile `< 768px` memakai tombol burger `44×44px`.
- **Footer Penuh (`bg-[#1e293b] text-white`):** Grid 3 kolom (*TrustCheck*, *Halaman & Akses*, *Privasi & Batasan*) + baris hak cipta & rujukan `IASC OJK (157)`.

### 2.3 Standar Bentuk, Radius & Aksi
- **Tombol & Input:** selalu **pill (`rounded-full`)** dengan tinggi sentuh minimum **`42px–46px`** (`34px–38px` khusus pil bank/kasus mikro). Tombol CTA utama sering menyertakan lingkaran panah `ArrowRight` (`bg-white/16` di tombol gelap, atau `bg-[#1e293b] text-white` di tombol putih).
- **Kartu:** sudut membulat besar **`rounded-[24px]` s.d. `rounded-[28px]`**, bayangan studio lembut (`shadow-[0_18px_46px_-22px_rgba(30,41,59,0.16)]`), **nol border tebal > 1px**, **nol ikon klise AI** (hindari *sparkles* atau lingkaran centang hijau neon).
- **Seragamkan Sorotan Anatomi Pesan:** URL *defang* memakai `bg-white px-2 py-0.5 font-mono text-[#1e293b] underline decoration-[#1e293b]/35`; tekanan urgensi memakai `bg-[#d9e3f0]/80`; *prompt injection* dicoret netral dengan tag `[DIISOLASI]`.

---

## 3. Struktur 7 Band Halaman Utama (`/`) — Acuan Proporsi & Irama

1. **Band 1 — Hero (`#F8FAFC`):** Kiri (`max-w-[580px]`): Headline 3 baris + subjudul + *Input Pill* (`ImagePlus`, input teks, tombol `Bedah →`) + 4 chip preset demo (`File .apk`, `Link Phishing`, `Olshop DP`, `Klarifikasi AI`). Kanan: foto daylight bersih (`/hero-trustcheck.jpg`) yang memudar lembut ke kiri + ombak kurva SVG `#1E293B` di bawah (`min-h-[calc(100svh-76px)]`).
2. **Band 2 — Kartu Kasus Polaroid (`#1E293B`):** 4 kartu Polaroid miring lembut (`lg:-rotate-2`, `lg:rotate-1`, lurus saat hover) berisi foto `4:3`, badge skor di pojok foto, judul kasus, dan subjudul biru `#3B66D4`.
3. **Band 3 — Cara Kerjanya (`#E8EEF5`):** Kiri: 3 langkah bernomor lingkaran `#1E293B`. Kanan: 3 kartu kipas berfoto dengan `border-[#1e293b]/10` + bayangan studio lembut (tanpa bezel hitam tebal).
4. **Band 4 — Hasil Bedah (`#F8FAFC`, `#hasil-bedah`):** Kiri: foto berbingkai `rounded-[28px]` + floating pill putih `94/100` (hanya angka + ringkasan 1 baris). Kanan: judul hasil, ringkasan, metadata, bar spektrum 5px `#1E293B`, kotak `Anatomi Bukti Pesan` (atau Panel Klarifikasi biru `#3B66D4` saat `needsClarification`), pil indikator klik-detail, dan 2 CTA pill.
5. **Band 5 — Multi-Input Pemeriksaan (`#E8EEF5`, `#cek-bukti`):** Terpusat (`max-w-[820px]`): 4 tab pill mode (`Pesan WA`, `Tautan`, `Screenshot ≤3MB`, `Nomor / Rekening`), textarea, amplop screenshot buram (*Lihat/Tutup*, *Hapus*), checkbox mode darurat `#D92D20`, tombol `Unggah Gambar` & `Bedah Bukti →`.
6. **Band 6 — Bento Aksi & Transparansi (`#F8FAFC`, `#bento-aksi`):** Grid `items-stretch` 2 kolom sama tinggi rata bawah (`lg:grid-cols-12`):
   - Kiri (`6 col`, `bg-[#1e293b]`): `Rencana & Jejak AI Agent` (daftar langkah bernomor `01–04` tanpa ikon centang neon) + link ke `/reports`.
   - Kanan Atas (`bg-[#3b66d4]`): Gerbang *Human-in-the-Loop* (`Laporkan atau tandai aman`), input catatan privat, opt-in screenshot, konfirmasi `Webhook OK`, dan kotak `Draf Laporan Resmi`.
   - Kanan Bawah (`bg-[#e8eef5]`, `flex-1`): `Penyelamatan cepat` dengan switcher `Skrip Balas` vs `Darurat 5 Mnt` (5 pil bank + IASC OJK + checklist).
7. **Band 7 — Banner Arsip (`#F8FAFC`):** 1 kartu putih `rounded-[28px]` dengan logo + ajakan cek `/reports` & `/privacy`, lalu masuk Footer penuh `#1E293B`.

---

## 4. Panduan Menyelaraskan 5 Halaman P0 Lainnya (Untuk Tim)

Gunakan komponen global **`TrustCheckNavbar`** + **`TrustCheckFooter`**, kontainer `max-w-[1280px] px-5 sm:px-10`, dan aturan visual berikut agar seluruh halaman terasa satu produk:

- **`/reports` (Arsip Laporan Publik):** Header band `#E8EEF5` dengan headline `font-heading font-extrabold` + bar pencarian pill aman (HMAC) + pil filter kategori (`bg-[#1e293b]` aktif, `bg-white` tidak aktif) + toggle `Produksi | Sandbox Demo`; area konten `#F8FAFC` menampilkan kartu `rounded-[24px] bg-white border border-[#1e293b]/10` dengan skor tabular `#1E293B`, target tersamar `font-mono`, dan jumlah laporan serupa.
- **`/moderation` (Antrean Moderasi Lapis 2):** Banner penanda mode `#1E293B` (atau `#3B66D4` saat `Demo Moderator`) + tombol pill `Reset Data Demo`; pil filter status; tata letak 2 kolom (`5 col` antrean kartu putih di `#E8EEF5` kiri + `7 col` panel inspeksi detail, amplop screenshot buram, dan 3 tombol pill keputusan: `Approve & Terbitkan`, `Gabung Duplikat`, `Tolak / False Positive` di kanan).
- **`/history` (Riwayat Pemeriksaan):** Header band `#E8EEF5` + filter status pill + tombol `+ Pemeriksaan Baru`; daftar kartu baris `rounded-[22px] bg-white` di atas `#F8FAFC` dengan aksi langsung (`Lanjutkan Klarifikasi →` atau `Lihat Ringkasan & Draf`).
- **`/login` (Masuk, Daftar & Demo 1-Klik):** Kanvas `#E8EEF5` berpusat dengan 1 kartu utama `rounded-[28px] bg-white shadow-[0_22px_50px_-20px_rgba(30,41,59,0.16)]` (`max-w-[460px]`): tab pill `Masuk | Daftar Akun`, input `rounded-full` / `rounded-[16px]`, dan kotak `#F8FAFC` untuk 2 tombol 1-klik (`Masuk Demo User` & `Masuk Demo Moderator`).
- **`/privacy` (Privasi & UU PDP):** Header band `#E8EEF5` + konten artikel editorial bersih (`max-w-[760px]` di atas `#F8FAFC`) dengan daftar kartu ringkas bernomor `01–04` (lingkaran `#1E293B`) seperti band *Cara Kerjanya* dan 2 tombol pill navigasi balik.

---

## 5. Checklist QA Sebelum Merge / Deploy
- [ ] Nol sisa warna di luar palet **Slate Cobalt Trust** (`#F8FAFC`, `#E8EEF5`, `#1E293B`, `#3B66D4`, `#64748B`, dan `#D92D20` khusus darurat).
- [ ] Nol efek kaca buram yang menyamarkan keterbacaan teks, nol border tebal > `1px` pada kartu konten.
- [ ] Nol *horizontal scroll* pada `1440×900` & `390×844` (`overflow-x: clip`), semua tombol/tab mobile ≥ `44px`.
- [ ] Font **`Plus Jakarta Sans`**, **`Inter`**, dan **`JetBrains Mono`** termuat penuh + nol error console & `npm run build` lulus.
