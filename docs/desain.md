# TrustCheck — Sistem Desain Final v5 (`Exploded Phone Forensic`)

> **Acuan Tunggal Tim Frontend** untuk seluruh halaman TrustCheck (`/`, `/reports`, `/moderation`, `/history`, `/login`, `/privacy`).  
> **Konsep Terkunci:** **Exploded Phone Forensic** *(mengadaptasi gaya storytelling fisik Hollin × Orrell Watch Repair × Emberbun + aturan `craft.md` & `review.md` dari `Motionsites-AI/claude-skill`)*.  
> **Pendekatan Hero Terkunci:** **Pendekatan C** — 1 aset visual HP terbelah 4 lapis resolusi tinggi + efek *pointer parallax* halus & *settle-zoom* + penunjuk HTML tajam (`01 · Pesan pancingan`, `02 · Jebakan .apk tersembunyi`). Cepat, tajam, aman untuk sprint 8 hari, dan ringan di HP.

---

## 1. Aturan Emas Visual (`Motionsites-AI/claude-skill`)

1. **Satu Fokus Bersih di Layar Pertama (Nol Kotak Kartu SaaS di Hero!):**
   - Hero hanya memuat: Top Bar minimalis + Judul Editorial Serif + Subjudul 1 baris + 1 *Input Pill* (lengkap dengan ikon upload screenshot ≤ 3 MB & tombol `Bedah ↗`) + Objek Fisik HP Terbelah 4 Lapis dengan 2 garis penunjuk tipis di udara terbuka.
   - **Dilarang keras** menaruh kotak widget dashboard (`94/100`, progress bar, atau kartu notifikasi melayang) di dalam layar pertama! Seluruh hasil bedah berada di **Ruang Kerja Forensik** tepat di bawah hero.
2. **Permukaan & Radius Konsisten (Nol Kotak Kaku 2015):**
   - Tombol & input utama: **pill (`rounded-full`)**.
   - Kartu ruang kerja & panel konten di bawah hero: **sudut membulat lega (`rounded-[24px]` s.d. `rounded-[28px]`)**, border tipis `1px solid rgba(16,32,48,0.08)`, bayangan studio sangat lembut (`0 12px 36px -16px rgba(16,32,48,0.10)`).
3. **Koreografi Masuk & Responsif (`craft.md`):**
   - Urutan masuk: Top Bar turun tipis (`-12px → 0`) → Judul *blur-rise* (`blur(10px) → 0`, `0.85s cubic-bezier(0.16,1,0.3,1)`) → Input pill naik halus → Objek HP *settle-zoom* (`scale(1.04 → 1)`, `1.4s`) + *pointer parallax* lembut (nonaktif otomatis pada `(hover: none)` & `prefers-reduced-motion: reduce`).
   - Pastikan **rest state selalu terlihat** (`opacity: 1` jika JS/animasi gagal) dan tidak ada *flash* warna salah pada `html, body`.

---

## 2. Token Warna & Tipografi

### 2.1 Palet Warna (Ceramic Mist Daylight — Segar, Bersih, Kredibel)
| Token | Hex / Nilai | Penggunaan |
| :--- | :--- | :--- |
| `--bg-canvas` | `#E7EFF2` → `#F4F7F8` | Kanvas hero *ceramic-mist* lembut (gradien halus vertikal/diagonal) |
| `--bg-workspace` | `#FFFFFF` | Kanvas ruang kerja & halaman konten (`/reports`, `/moderation`, `/history`) |
| `--bg-subtle` | `#F5F7F9` | Permukaan panel sekunder, tab tidak aktif, kotak bukti teks |
| `--ink-primary` | `#0F1E2E` | Teks utama, headline serif, tombol CTA primer (`Bedah ↗`, `Coba Demo`, `Laporkan`) |
| `--ink-muted` | `#526476` | Subjudul, metadata, label sekunder (kontras ≥ 4.5:1 di atas putih & mist) |
| `--accent-danger` | `#D92D20` | Indikasi risiko tinggi (`.APK`, kail phishing, tombol darurat 5 menit) |
| `--accent-warn` | `#D97706` | Indikasi waspada / tekanan waktu |
| `--accent-clarify` | `#1D4ED8` | Status Klarifikasi Adaptif AI (butuh info tambahan) |
| `--accent-safe` | `#15803D` | Status aman / Webhook berhasil terkirim / terverifikasi |
| `--border-hairline` | `rgba(15, 30, 46, 0.10)` | Garis pemisah & bingkai kartu halus |

### 2.2 Sistem Tipografi (Maks. 2 Keluarga Utama + 1 Mono Teknis)
- **Display / Headline & Brand:** **`Instrument Serif`** (weight `400`, tracking `-0.03em`, line-height `0.98`, ukuran hero `clamp(42px, 5.4vw, 76px)`). Memberi karakter editorial kelas studio seperti *Orrell Watch Repair*.
- **UI & Body:** **`Inter`** (weight `400 / 500 / 600`, body `15px–16px`, line-height `1.55`, tombol `13.5px–14px` weight `500`).
- **Teknis / Forensik:** **`JetBrains Mono`** (`11px–13px`, `font-variant-numeric: tabular-nums`) khusus untuk target tersamar (`jnt-cek-paket[.]xyz`), skor `94/100`, log SSE `tool_calling`, dan durasi `ms`.

---

## 3. Implementasi Hero Pendekatan C (`/` Layar Pertama)

- **Top Bar (tinggi `72px`, `max-w-[1320px]`):**
  - Kiri: Mark SVG geometris **shield-lens** + wordmark **`TrustCheck`** (*Instrument Serif*, `22px`, `#0F1E2E`).
  - Tengah (desktop ≥ 768px): 4 link renggang bersih (`Periksa`, `Laporan`, `Riwayat`, `Moderasi` + titik kecil jumlah antrean). Di HP `< 768px`: tombol burger halus → *bottom sheet / frosted drawer*.
  - Kanan: 1 pill solid `#0F1E2E` teks putih **`Coba Demo`** (membuka menu cepat 1-klik `Demo User` / `Demo Moderator` atau langsung loncat ke kasus demo).
- **Grid Hero 2 Kolom (`lg:grid-cols-12`, `min-h-[calc(100svh-72px)]`):**
  - **Kiri (5 kolom):**
    - Headline 2 baris: **`Begini cara jebakan` / `itu bersembunyi.`**
    - Subjudul 2 baris: *"Tempel chat WA, tautan .apk, screenshot, atau rekening — AI Agent membedahnya sebelum kamu klik."*
    - **Input Pill Utama:** `rounded-full bg-white/90 backdrop-blur-md shadow-[0_14px_34px_-12px_rgba(15,30,46,0.16)] border border-white` berisi:
      - Tombol ikon upload screenshot (`≤ 3 MB`) di kiri,
      - Input teks fleksibel (`Tempel pesan WA, link, atau rekening...`),
      - Tombol pill solid `#0F1E2E` **`Bedah`** dengan lingkaran putih panah `↗` di kanan.
    - Di bawah input pill: baris 4 *micro-chip* demo super tenang (`File .apk`, `Link Phishing`, `Olshop DP`, `Klarifikasi AI`) agar juri & voter QR bisa tes 1 klik.
  - **Kanan (7 kolom — Pendekatan C):**
    - Aset visual HP terbelah 4 lapis bersih tanpa bingkai browser palsu (diletakkan di `public/trustcheck-exploded-hero.webp` / `.jpg`, menyatu mulus ke warna `#E7EFF2` memakai *radial edge mask*).
    - Efek *pointer parallax* ringan (`±8px` mengikuti kursor di desktop, nonaktif di layar sentuh).
    - 2 penunjuk HTML tajam (*floating pointer callout*, tanpa kotak besar!): **`01 · Pesan pancingan`** & **`02 · Jebakan .apk tersembunyi`**.
- **Baris Bawah Hero:** Kiri `↓ Gulir ke meja forensik`, kanan `Indikasi risiko awal · Data sintetis`.

---

## 4. Blueprint 6 Halaman & Responsif Mobile (`390×844`)

### 4.1 Ruang Kerja Forensik (`/` di bawah Hero — Transisi *Sheet* Melengkung `rounded-t-[36px] bg-white`)
1. **Bar Mode Input (4 Tab Pill Halus):** `Pesan WA` · `Tautan` · `Screenshot ≤3MB` · `Nomor / Rekening`, plus amplop pratinjau screenshot buram (*click-to-reveal*) & checkbox *Sudah terlanjur klik/transfer*.
2. **Grid Hasil 2 Kolom (`lg:grid-cols-12`, gap `28px`):**
   - **Kiri (7 kolom) — Lembar Bedah Bukti:**
     - Header skor tabular (`94 / 100`, badge kategori, `Risk Floor aktif` jika berlaku, target tersamar, jumlah laporan serupa) + **bar spektrum risiko tipis 6px terkalibrasi** (bukan donat progres generik).
     - **Anatomi Pesan:** Teks pesan dengan sorotan interaktif (URL di-*defang* dalam pil merah lembut, kalimat paksaan waktu disorot kuning lembut, *prompt injection* dicoret & dilabeli `DIISOLASI`).
     - Jika agen memanggil `request_clarification`: tampil **Panel Klarifikasi Adaptif** (aksen biru `#1D4ED8`) dengan 2 pertanyaan + input balasan untuk melanjutkan sesi via `parent_check_id`.
   - **Kanan (5 kolom) — Jejak Agen & Keputusan Manusia:**
     - **Kartu Rencana & Live SSE Trace (`#0F1E2E` dark ink surface, `rounded-[24px]`):** Menampilkan **`Rencana Agen`** di bagian atas + log langkah *tool calling* secara berurutan (`ms`, status `✓` / `menunggu manusia`, label `gemini` / `fallback_deterministic`).
     - **Kartu Keputusan Manusia (HITL):**
       - Switcher **`Skrip Balas`** vs **`Darurat 5 Mnt`** (pilihan bank BCA/BRI/Mandiri/BNI/E-Wallet + checklist langkah penyelamatan).
       - Catatan privat moderator + opt-in simpan screenshot.
       - Tombol aksi jelas: Primer **`Laporkan ke Moderator`** (solid `#0F1E2E`), Sekunder **`Tandai Aman`** (border halus).
       - Setelah klik *Laporkan*: muncul konfirmasi **`Webhook Discord/Telegram Terkirim`** + kotak **Draf Laporan Resmi Siap Salin** (1-klik salin untuk kanal pengaduan IASC OJK / bank).

### 4.2 Halaman Lainnya (100% Satu Bahasa Visual)
- **`/reports` (Arsip Publik):** Header bersih + bar pencarian aman (HMAC) & filter pil kategori + daftar kartu horizontal *clean* (`rounded-[20px]`, menampilkan `masked_identifier`, skor tabular, kategori, `public_summary`, `similar_count`, dan badge `Data Demo` jika sandbox).
- **`/moderation` (Antrean Moderasi):** Banner penanda jelas jika sedang login sebagai `Mode Demo Moderator (Sandbox)` + tombol `Reset Demo`. Layout 2 kolom: daftar antrean `pending_review` di kiri, detail bukti + amplop screenshot buram + kandidat duplikat + tombol **`Approve Publish`** (hijau/gelap), **`Merge Duplicate`** (amber), **`Dismiss`** (abu) di kanan.
- **`/history` (Riwayat):** Daftar baris bersih dengan filter status (`Semua`, `Dilaporkan`, `Ditandai Aman`, `Klarifikasi`, `Darurat`), waktu, target tersamar, dan skor.
- **`/login` (Masuk & Demo):** Kanvas *ceramic-mist* lembut dengan 1 kartu putih bersih `rounded-[28px]` di tengah: form email/password + pemisah + 2 tombol 1-klik **`Masuk Demo User`** & **`Masuk Demo Moderator`**.
- **`/privacy` (Privasi & UU PDP):** Layout artikel editorial bersih (`max-w-[720px]`) menjelaskan prinsip indikasi awal, HMAC-SHA256, opt-in screenshot, dan aturan data sintetis.

### 4.3 Aturan Wajib Mobile (`390×844` — Juri & Voter QR Poster)
- **Nol *horizontal scroll*** (`overflow-x: clip` pada root).
- Di HP, Hero menyusun rapi 1 kolom: Judul & Input Pill di atas, gambar HP terbelah di bawahnya (atau tampil proporsional `aspect-[16/10]`) agar input langsung terjangkau jempol tanpa perlu scroll jauh.
- Semua tombol & tab punya target sentuh minimal **`44px`**.
- Tab input 4 mode pas di layar `390px` tanpa terpotong di tepi kanan.

---

## 5. Checklist QA Visual Sebelum Deploy (`review.md`)
- [ ] Nol error console, nol request gagal (404/500), nol *horizontal overflow* di `1440×900` & `390×844`.
- [ ] Font `Instrument Serif`, `Inter`, dan `JetBrains Mono` termuat penuh (bukan fallback sistem).
- [ ] Hero 100% bebas kotak widget SaaS, aset HP menyatu mulus ke latar `#E7EFF2` tanpa bingkai browser palsu.
- [ ] Seluruh alur interaktif bekerja mulus: 4 preset demo, *agent_plan* adaptif, klarifikasi, *Skrip Balas*, *Darurat 5 Mnt*, *Laporkan + Webhook + Draf Laporan Resmi*, dan responsif HP.
