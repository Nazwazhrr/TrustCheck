# TrustCheck

**Pre-Transaction Trust Layer** untuk membantu pengguna Indonesia membedah indikasi penipuan transaksi digital (chat WhatsApp, tautan `.apk` / phishing, screenshot, nomor HP, atau rekening) sebelum klik atau transfer — **tanpa wajib login**.

> **Catatan:** Seluruh hasil analisis bersifat *indikasi risiko awal* untuk pencegahan dini, bukan bukti atau vonis hukum.

---

## Fitur Utama

- **Bedah Bukti Tanpa Login (`/`):** Tempel pesan chat, URL, nomor/rekening, atau unggah/tempel (`Cmd+V` / drag-and-drop) screenshot hingga 3 MB dengan *streaming* SSE real-time.
- **AI Agent TrustCheck (Autonomous Agentic Skills):**
  - `probe_url_live` — inspeksi URL & redirect (anti-SSRF, metode `HEAD` tanpa mengunduh file, cek allowlist 13 merek resmi Indonesia, shortlink, *typosquatting*, non-HTTPS, dan payload `.apk`/`.exe`).
  - `analyze_channel_mismatch` — deteksi kontradiksi saluran resmi vs nomor/rekening pribadi serta taktik *social engineering* (urgensi palsu, penolakan rekber, permintaan OTP/PIN).
  - `match_scam_patterns` & `check_duplicate_reports` — pencocokan pola modus dan hash duplikat di arsip komunitas Supabase.
  - **Objective Risk Floor ≥ 75** — batas skor objektif untuk indikator berisiko tinggi (seperti `.apk` atau domain tiruan bank).
  - **Adaptive Clarification Gate** — menahan skor (`insufficient_data`) dan bertanya balik jika bukti terlalu minim.
- **Human-in-the-Loop & Penyelamatan Cepat:** Skrip balasan WA yang natural, Panduan Darurat 5 Menit per bank/e-wallet (`BCA`, `BRI`, `Mandiri`, `BNI`, `E-Wallet`) + IASC OJK 157, serta eskalasi laporan ke moderator beserta draf laporan resmi.
- **Arsip Laporan Komunitas (`/reports`):** Pencarian aman berbasis teks & HMAC-SHA256, filter kategori modus, sinkronisasi URL query, dan *pagination* — 100% bebas PII dari view `public_scam_reports`.

---

## Keamanan & Privasi (*Privacy-by-Design*)

- **Hashing & Masking Deterministik:** Nomor HP, rekening, dan URL dinormalisasi, di-defang (`[.]`, `/[redacted-path]`), disamarkan (`0812-****-7891`), dan di-hash dengan **HMAC-SHA256** sebelum pencocokan.
- **Karantina Prompt Injection:** Seluruh bukti pengguna diisolasi dalam batas `<untrusted_suspect_content>` dan disaring redaktor PII (`public_summary`, `public_indicators`).
- **Otorisasi & Isolasi Sandbox Demo:** Cookie sesi tamu (`tc_guest_session`) dan peran demo (`tc_demo_role`) menggunakan token `HttpOnly` bertanda tangan HMAC, dengan isolasi ketat `is_demo = true` vs data produksi serta pencatatan audit di `public.audit_actions`.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack, `output: "standalone"`) & TypeScript
- **UI & Animasi:** Tailwind CSS v4, Lucide Icons, GSAP + ScrollTrigger, Lenis
- **Database, Auth & Storage:** Supabase (PostgreSQL, RLS, Supabase Auth, Private Storage `evidence-images`)
- **AI Agent Engine:** `@google/genai` (Native Function Calling + fallback deterministik)

---

## Struktur Halaman & Pembagian Tim

| Rute | Status | Keterangan |
| :--- | :--- | :--- |
| `/` | Aktif | Halaman utama bedah bukti, hasil forensik, jejak AI Agent, dan penyelamatan cepat. |
| `/reports` | Aktif | Arsip laporan publik terverifikasi bebas PII (`public_scam_reports`). |
| `/moderation` | Siap disempurnakan | Panel antrean moderasi Lapis 2 (API hardened & signed evidence URL sudah siap). |
| `/history` | Siap dibangun | Riwayat pemeriksaan pengguna (`GET /api/history` sudah siap). |
| `/login` | Siap dibangun | Masuk/Daftar Supabase Auth & 1-klik Sandbox Demo (`/api/demo/auth`, `/api/auth/*` sudah siap). |
| `/privacy` | Siap dibangun | Penjelasan privasi UU PDP & tombol reset sesi tamu (`/api/session/clear` sudah siap). |

> Panduan visual, palet warna (*Cool Daylight Editorial / Slate Cobalt Trust*), dan tipografi mengacu pada [docs/desain.md](docs/desain.md).

---

## Cara Menjalankan di Lokal

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Siapkan environment variables**
   Salin `.env.example` menjadi `.env.local` lalu isi kredensial Supabase, API key AI, dan secret HMAC:
   ```bash
   cp .env.example .env.local
   ```

3. **Siapkan database Supabase**
   Jalankan [supabase/schema.sql](supabase/schema.sql) dan [supabase/seed.sql](supabase/seed.sql) di SQL Editor proyek Supabase kamu.

4. **Jalankan server pengembangan**
   ```bash
   npm run dev
   ```
   Buka `http://localhost:3000`.

5. **Verifikasi lint & production build**
   ```bash
   npm run lint && npm run build
   ```
