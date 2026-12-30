# TrustCheck — Sistem Desain Final v8 (`Editorial Hybrid + GSAP/Lenis`)

> **Acuan Tunggal Tim Frontend** untuk seluruh 6 halaman P0 TrustCheck (`/`, `/reports`, `/moderation`, `/history`, `/login`, `/privacy`) serta halaman referensi aktif (`/v2` sebagai standar desain terbaru).  
> **Arah Estetika Terkunci:** **Cool Daylight Editorial** — kertas alabaster sejuk (`#F7F9FC`), tinta obsidian (`#0F172A`), kontras pita warna yang tegas (`#0F172A` gelap ↔ `#F7F9FC` terang ↔ `#E2E8F0` mist), aksen biru kobalt terkendali (`#2554D7` / `#3B66D4`), fotografi daylight realistis berbingkai studio, dan gerak **GSAP + ScrollTrigger + Lenis** `60fps` yang patuh `prefers-reduced-motion`.  
> **Aturan Keras Anti-AI-Slop:** **Nol** warna hijau SpotKat, **nol** krem/kuning hangat, **nol** `backdrop-blur` glassmorphism, **nol** serif tipis, **nol** `JetBrains Mono` *uppercase* untuk label UI dekoratif (mono khusus teks teknis: URL ter-*defang*, nama fungsi `tool()`, latensi `ms`, dan draf OJK), **nol** titik berdenyut (`animate-ping`), **nol** kartu peringatan `border-l-4`, dan **nol** preset kasus dummy.

---

## 1. Identitas Visual & Token Warna (`src/app/globals.css`)

Seluruh token menggunakan awalan semantik `--tc-*`:

| Token CSS | Nilai | Peran & Pemakaian Nyata |
| :--- | :--- | :--- |
| `--tc-canvas` | `#F7F9FC` | Kanvas halaman utama, Masthead solid, `#cara-kerja`, Bento `#bento-aksi`, Strip Arsip |
| `--tc-surface` | `#FFFFFF` | Kartu form `#cek-bukti`, `VerdictMonolith`, `EvidenceAnatomyCard`, bingkai foto studio, kartu 3 modus |
| `--tc-surface-subtle` | `#EEF2F7` | Laci internal, panel `Penyelamatan Cepat`, amplop screenshot buram, tombol sekunder |
| `--tc-surface-hover` | `#E2E8F0` | Pita kontras `Terhindar sebelum klik.` (`border-y border-[#CBD5E1]`), trek gauge vonis, hover tombol |
| `--tc-ink` | `#0F172A` | Tinta obsidian utama, Hero CTA, Band 2 gelap `#cek-bukti`, kartu gelap *Rencana & Jejak AI Agent*, Footer |
| `--tc-ink-hover` | `#1E293B` | Status hover CTA primer `#0F172A` |
| `--tc-ink-secondary` | `#334155` | Teks isi paragraf, subjudul, detail indikator |
| `--tc-ink-muted` | `#64748B` | Sub-label, metadata ringan, caption sekunder |
| `--tc-border` / `--tc-border-strong` | `rgba(15, 23, 42, 0.10)` / `0.18` | Hairline `1px` arsitektural pada seluruh kontainer |
| `--tc-cobalt` (`hover` / `soft`) | `#2554D7` (`#1D44B8` / `#EEF3FD`) | Aksen fokus, nomor & garis progres `#cara-kerja`, kartu *Human-in-the-Loop* (`#3B66D4`), alur Klarifikasi |

### Triad Semantik Vonis Risiko (`VerdictPanel.tsx`)
Permukaan kartu tetap `#FFFFFF`; warna semantik diterapkan pada **garis atas `4px`**, **stempel pill solid**, **angka skor tabular**, dan **batang meteran**:

| Status / Level | Token | Hex | Label Stempel |
| :--- | :--- | :--- | :--- |
| **Bahaya (`high` / Risk Floor ≥75)** | `--tc-danger` (`deep` / `soft` / `border`) | `#C81E1E` (`#991B1B` / `#FEF2F2` / `#FECACA`) | `Bahaya · Risiko Tinggi` |
| **Waspada (`medium`)** | `--tc-warn` | `#C2570A` | `Waspada · Risiko Sedang` |
| **Relatif Aman (`low`)** | `--tc-safe` | `#0F766E` *(mineral teal)* | `Relatif Aman` |
| **Klarifikasi (`insufficient_data`)** | `--tc-cobalt` | `#2554D7` | `Perlu Klarifikasi` |

---

## 2. Tipografi, Logo & Disiplin Gerak (`60fps`)

### 2.1 Skala Font Resmi (`src/app/layout.tsx`)
1. **Display / Heading & Wordmark (`.font-heading`):** **`Plus Jakarta Sans`** (`600, 700, 800`)
   - Hero `h1`: `clamp(38px, 5vw, 66px)`, `800`, `leading-[1.03]`, `tracking-[-0.036em]`.
   - Angka Skor Vonis: `56px–60px`, `800`, `leading-none`, `tracking-[-0.05em]`, `.tabular`.
   - Section `h2`: `28px–42px`, `800`, `leading-[1.08–1.1]`, `tracking-[-0.03em]`.
2. **Body & Label UI (`.font-sans`):** **`Inter`** (`400, 500, 600, 700`), `13px–16px`, *sentence case* (tanpa *uppercase* monospace pada label UI).
3. **Telemetri Teknis (`.font-mono` + `.tabular`):** **`JetBrains Mono`** (`400, 500, 600`) — **hanya** untuk URL ter-*defang*, target tersamar (`maskedIdentifier`), nama fungsi `tool()`, latensi `ms`, kode referensi laporan, dan draf IASC OJK.

### 2.2 Brand Mark (`TrustCheckLogoMark`)
- **Precision Aperture / Split-Bracket Mark** (`28×28` SVG geometris: dua braket sudut arsitektural berlawanan yang membingkai prisma kobalt `#2554D7`, dengan prop `inverted` memakai putih + `#60A5FA` di atas Footer `#0F172A`).

### 2.3 Koreografi Gerak (`GSAP` + `ScrollTrigger` + `Lenis`)
- **Smooth Momentum Scroll:** `Lenis` (`duration: 1.2`, `smoothWheel: true`) tersinkron ke `ScrollTrigger.update` dan `gsap.ticker`.
- **Hero:** Masked *line-rise* pada 3 baris `h1`, *scroll-scrub* parallax pada foto Hero, dan tombol magnetik (`gsap.quickTo`).
- **Form `#cek-bukti`:** Bangkit dalam perspektif 3D (`rotateX: 14° → 0°`, `scale: 0.88 → 1`) mengikuti *scroll*, garis bawah tab meluncur mulus, dan `scan-beam` aktif saat `isStreaming`.
- **Bagian `#cara-kerja`:** Garis progres `#2554D7` terisi turun saat *scroll*, foto *diptych* terbuka lewat tirai `clip-path` (`CurtainPhoto`) dengan *counter-parallax* berlawanan arah.
- **Kartu `Terhindar sebelum klik.`:** Terbuka dari dek bertumpuk 3D (`ScrollTrigger scrub`) dan bereaksi terhadap kursor (`TiltThreatCard`).
- **Hasil Vonis:** Angka skor berhitung naik halus (`620ms` *cubic ease-out*) dan baris jejak SSE masuk berurutan (`trace-item-enter`).
- **Aksesibilitas:** Seluruh animasi dan `Lenis` dinonaktifkan otomatis oleh `gsap.matchMedia()` & `@media (prefers-reduced-motion: reduce)`.

---

## 3. Susunan 7 Bagian Halaman Utama Standar (`/v2` Blueprint)

1. **Masthead (`TrustCheckNavbar.tsx`):** `h-[68px]` solid `#F7F9FC` + `1px solid #E2E8F0` bawah, logo *Precision Aperture*, 4 tautan (`Periksa`, `Laporan`, `Riwayat`, `Moderasi` + badge antrean live), dan kontrol `Masuk / Demo`.
2. **Band 1 — Hero Editorial (`#F7F9FC`):** Foto potret `/hero-trustcheck.jpg` memudar di kanan + headline 3 baris + **satu CTA bersih (`Mulai Bedah Bukti →`)** tanpa form duplikat, diakhiri transisi gelombang SVG `#0F172A`.
3. **Band 2 — Form Bedah Bukti Lengkap (`#cek-bukti`, latar gelap `#0F172A`):** Satu-satunya form input utama (4 tab mode, textarea + tempel/drop gambar, amplop screenshot buram `≤3 MB`, centang Mode Darurat, dan CTA `Bedah Bukti →`).
4. **Band 3 — Progressive Forensic Dossier (`#hasil-bedah`, muncul saat aktif/streaming):** `VerdictMonolith` (triad status instan + angka skor + laci Klarifikasi Adaptif inline) & `EvidenceAnatomyCard` (sorotan `defanged_url`, `urgency`/`money_pressure`, `injection` `DIISOLASI`, serta `Indikator Temuan`).
5. **Band 4 — Cara Kerja Verifikasi (`#cara-kerja`, latar `#F7F9FC`):** Kiri 3 kartu bernomor `01–03` dengan tag ringkas dan garis progres `#2554D7`; kanan *diptych* 2 foto berbingkai mat putih berlapis bayangan studio (`/polaroid-phishing.jpg`, `/polaroid-apk.jpg`).
6. **Band 5 — Terhindar Sebelum Klik (latar `#E2E8F0` + `border-y border-[#CBD5E1]`):** Statistik live Supabase + 3 kartu modus realistis (`/polaroid-apk.jpg`, `/polaroid-phishing.jpg`, `/polaroid-olshop.jpg`).
7. **Band 6 — Transparansi & Aksi Penyelamatan (`#bento-aksi`, latar `#F7F9FC`):** Bento 3 kartu live-wired: kiri kartu gelap `#0F172A` *Rencana & Jejak AI Agent* (saat idle tampil tenang tanpa kotak bertumpuk), kanan atas kartu kobalt `#3B66D4` *Human-in-the-Loop*, kanan bawah kartu `#EEF2F7` *Penyelamatan cepat* (`Skrip Balas` & `Darurat 5 Mnt` 5 bank + IASC OJK 157).
8. **Band 7 — Strip Arsip Komunitas + Footer (`TrustCheckFooter.tsx`):** Kartu putih *Cek arsip laporan terverifikasi komunitas* (`/reports` & `/privacy`) diikuti Footer obsidian `#0F172A` 3 kolom.

---

## 4. Panduan Konsistensi untuk 5 Halaman P0 Lainnya (`/reports`, `/moderation`, `/history`, `/login`, `/privacy`)

- Gunakan **Navbar & Footer yang sama** (`TrustCheckNavbar` & `TrustCheckFooter`), kanvas `#F7F9FC`, kartu `#FFFFFF` `rounded-[20px]` `border-[#0F172A]/10`, dan warna semantik vonis yang seragam (`#C81E1E`, `#C2570A`, `#0F766E`, `#2554D7`).
- Pertahankan tipografi *sentence case* **`Inter` / `Plus Jakarta Sans`** untuk semua judul, label, dan tombol UI; simpan `JetBrains Mono` khusus untuk hash/ID tersamar, URL ter-*defang*, stempel waktu, dan kode laporan.
- Pastikan seluruh data uji memakai **100% data sintetis** (`.invalid` / `****-000x`) sesuai aturan lomba.
