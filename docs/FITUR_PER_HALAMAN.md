# TrustCheck — Kunci Fitur Fungsional Per Halaman (P0 & P1)

> **Nama Produk:** TrustCheck  
> **Target Utama:** Pembeli Online Transaksi Langsung (*Direct-Chat* WA / Sosmed / Non-Rekber)  
> **Acuan Teknis:** `TRUSTCHECK_SPEC.md`  
> **Aturan Kunci Tim:** Setiap fitur yang tertulis di bawah ini wajib berfungsi nyata (nol tombol mati/pajangan). Kerjakan seluruh **P0 (6 halaman)** sampai stabil terlebih dahulu sebelum menyentuh **P1**.

---

## Ringkasan Akses Aktor
| Aktor | Halaman yang Dapat Diakses |
| :--- | :--- |
| **Tamu (`Guest / Anon`)** | `/` (periksa, klarifikasi, tandai aman, mode darurat), `/reports`, `/login`, `/privacy` |
| **Pengguna Login (`User` / `Demo User`)** | Semua akses Tamu + lapor ke moderator di `/` (Webhook + Draf Laporan Resmi) + `/history` |
| **Moderator Demo (`demo_moderator`)** | Semua akses User + `/moderation` (**terisolasi ketat hanya data `is_demo = true`**) + Reset Data Demo |
| **Moderator Produksi (`moderator`)** | Semua akses User + `/moderation` (data nyata `is_demo = false` & demo) |

---

## 1. Halaman `/` — Pemeriksaan & Bedah Bukti (Halaman Utama · P0)

### 1.1 Multi-Input Pemeriksaan (Tanpa Login)
- [ ] Input **Pesan WA / SMS / Chat Penjual** (teks bebas).
- [ ] Input **Tautan / URL** (diproses aman di server, tidak pernah dibuka di perangkat pengguna).
- [ ] Input **Nomor HP / Nomor Rekening** (otomatis dinormalisasi & dicocokkan via HMAC-SHA256 di server).
- [ ] **Upload Screenshot** (`multipart/form-data`, hanya `JPG / PNG / WEBP`, maksimal **3 MB**, opsional disimpan ke storage privat hanya jika user memilih melapor + centang *opt-in*).
- [ ] **4 Kasus Demo 1-Klik:**
  1. `File .apk Kurir` (mengandung tautan `.apk`, tekanan waktu, & uji *prompt injection*).
  2. `Link Phishing Bank` (domain tiruan + permintaan OTP/PIN).
  3. `Olshop Non-Rekber` (harga tidak wajar + paksaan DP langsung).
  4. `Klarifikasi Adaptif AI` (hanya nomor HP tanpa kronologi → memicu cabang `request_clarification`).
- [ ] Checkbox **"Sudah terlanjur klik tautan / kirim transfer"** untuk langsung mengaktifkan *Protokol Darurat 5 Menit*.

### 1.2 Eksekusi AI Agent Adaptif (*Real-Time SSE* · `POST /api/checks`)
- [ ] Menampilkan **Rencana Agen (`agent_plan`)** secara terlihat sebelum/saat *tool* berjalan.
- [ ] Percabangan *tool* adaptif berdasarkan jenis input (bukan pipeline statis):
  - `deterministic_extractor` (regex, normalizer, masking, HMAC — tanpa LLM).
  - `vision_evidence_extract` (jika ada screenshot).
  - `probe_url_and_domain` (hanya jika ditemukan URL/domain).
  - `search_similar_reports` (pencocokan HMAC dengan isolasi `is_demo`).
  - `request_clarification` (jika bukti minim/ambigu & 0 kecocokan DB).
  - `compose_assessment_and_actions` (skor, ringkasan bebas-PII, skrip, darurat).
- [ ] **Fallback Deterministik:** tetap menghasilkan skor & indikator secara transparan (`analysis_mode: "fallback_deterministic"`) bila API Gemini limit/timeout.

### 1.3 Klarifikasi Adaptif (Jika Bukti Kurang)
- [ ] Jika `needs_clarification = true`: agen tidak mengarang skor (`risk_score = null`), menampilkan 2 pertanyaan klarifikasi, menyediakan input jawaban, dan melanjutkan analisis lewat `parent_check_id`.

### 1.4 Hasil Bedah Bukti
- [ ] Menampilkan skor risiko `0–100` (dengan **Objective Risk Floor ≥ 75** untuk indikator teknis objektif seperti `.apk` / domain *typosquatting* resmi).
- [ ] Menampilkan kategori modus, `masked_identifier`, daftar indikator bukti yang dapat dipilih detailnya, jumlah laporan serupa (`similar_count`), dan label wajib *"Indikasi Risiko Awal — Bukan Bukti atau Vonis Hukum"*.
- [ ] Menyorot bagian pesan berbahaya (URL otomatis di-*defang* agar tidak bisa diklik; teks *prompt injection* ditandai terisolasi).

### 1.5 Aksi Penyelamatan Langsung
- [ ] **Skrip Balasan Sopan** + tombol **Salin Skrip** untuk menguji keaslian pengirim.
- [ ] **Protokol Darurat 5 Menit** per bank/e-wallet (`BCA`, `BRI`, `Mandiri`, `BNI`, `E-Wallet`) berisi hotline resmi, rujukan **IASC OJK**, checklist langkah, dan pencatatan aktivasi darurat (`POST /api/checks/[id]/emergency`).

### 1.6 Gerbang Keputusan Manusia (*Human-in-the-Loop*) + Aksi Pasca-Approval
- [ ] **Tandai Aman (*False Positive*):** `POST /api/checks/[id]/mark-safe` — menandai sesi aman tanpa masuk antrean moderasi.
- [ ] **Approve & Laporkan ke Moderator** *(wajib login / 1-klik Demo User)* — `POST /api/reports`:
  - Input opsional catatan privat untuk moderator + opsi *opt-in* lampirkan screenshot ke storage privat.
  - Menyimpan laporan (`pending_review`), menautkan otomatis kandidat duplikat (`duplicate_of_id`), menembak **Webhook Discord / Telegram bebas-PII** ke moderator, dan mencatat `audit_actions`.
  - Menghasilkan **Draf Laporan Resmi Siap Salin (`official_report_draft`)** + tombol **Salin Draf** (format ringkas siap tempel ke kanal pengaduan IASC OJK / *call center* bank).

---

## 2. Halaman `/reports` — Arsip Laporan Publik Terverifikasi (P0)
- [ ] Membaca hanya dari view aman `public_scam_reports` (`status = 'published_indication'`, **0% PII mentah**).
- [ ] **Pemisah Scope Data:** pindah antara laporan **Produksi** dan **Sandbox Demo** (`?scope=production|demo`).
- [ ] **Pencarian Aman (HMAC Server-Side):** cari nomor HP, nomor rekening, atau domain lewat `GET /api/reports?q=...` tanpa mengekspos data mentah.
- [ ] **Filter Kategori:** `Semua`, `File .APK`, `Link Phishing`, `Penipuan Olshop`, `CS Palsu`, `Investasi Bodong` + tombol **Reset Filter**.
- [ ] Lihat detail ringkasan publik (`public_summary`), indikator pola (`public_indicators`), skor risiko, dan jumlah laporan serupa (`similar_count`).

---

## 3. Halaman `/moderation` — Antrean Moderasi Lapis 2 (P0)
- [ ] **Guard Akses Role:** hanya terbuka untuk `moderator` (semua data) & `demo_moderator` (**hanya data `is_demo = true`**). Pengunjung lain diarahkan ke pintasan **Masuk 1-Klik Demo Moderator** / `/login`.
- [ ] **Filter Status Antrean:** `Pending Review` (default), `Published`, `Merged Duplicate`, `Dismissed`.
- [ ] **Panel Inspeksi Moderator:** menampilkan ringkasan publik, `summary_excerpt`, catatan privat pelapor (`user_note`), jejak AI Agent (`tool_trace`), info kandidat duplikat, dan **buka/tutup bukti screenshot privat** (signed URL Supabase Storage jika pelapor *opt-in*).
- [ ] **3 Keputusan Moderasi** (`PATCH /api/reports/[id]/review`) + notifikasi Webhook + pencatatan `audit_actions`:
  1. **Approve & Terbitkan** (`approve_publish`) → terbit ke `/reports`.
  2. **Gabung Duplikat** (`merge_duplicate`) → menaikkan `similar_count` laporan induk.
  3. **Tolak / *False Positive*** (`dismiss_false_positive`) → tidak diterbitkan.
- [ ] **Reset Data Demo** (`POST /api/demo/reset`): mengembalikan data `is_demo = true` ke 5 kasus fiktif awal tanpa menyentuh data produksi.

---

## 4. Halaman `/history` — Riwayat Pemeriksaan Pribadi (P0)
- [ ] **Guard Akses:** khusus user login (`user` / `demo_user`); tamu melihat pintasan ke `/login` atau 1-klik Demo User.
- [ ] Daftar kronologis `check_sessions` milik user (`GET /api/history`) lengkap dengan tanggal, tipe input, `masked_identifier`, kategori, skor, dan `session_status`.
- [ ] **Filter Status:** `Semua`, `Perlu Klarifikasi`, `Dilaporkan`, `Ditandai Aman`, `Mode Darurat`.
- [ ] **Lanjutkan Klarifikasi:** membuka kembali sesi `needs_clarification` ke `/` dengan `parent_check_id`.
- [ ] **Lihat Ulang Detail:** membuka kembali ringkasan, jejak AI Agent, dan menyalin ulang **Draf Laporan Resmi** untuk sesi yang sudah dilaporkan.

---

## 5. Halaman `/login` — Autentikasi & Akun Demo 1-Klik (P0)
- [ ] **Masuk & Daftar Akun** standar (email + password via Supabase Auth).
- [ ] **1-Klik Masuk Demo User** (`POST /api/demo/auth` → `demo_user`).
- [ ] **1-Klik Masuk Demo Moderator** (`POST /api/demo/auth` → `demo_moderator`).
- [ ] Tautan kembali untuk lanjut periksa tanpa login ke `/`.

---

## 6. Halaman `/privacy` — Privasi, UU PDP & Batasan Sistem (P0)
- [ ] Penjelasan prinsip **Indikasi Risiko Awal** (bukan bukti atau vonis hukum, bukan verifikasi rekening resmi bank).
- [ ] Penjelasan mekanisme perlindungan data (**UU PDP**): HMAC-SHA256 server-side, masking deterministik, URL *defanging*, PII Redactor, dan penyimpanan screenshot *opt-in* privat (≤ 3 MB).
- [ ] Penjelasan isolasi akun demo (`demo_moderator` hanya mengakses `is_demo = true`) dan aturan pengujian publik menggunakan **data sintetis/fiktif**.

---

## 7. Halaman `/dashboard` — Statistik Tren Modus (P1 · Bonus Opsional)
- [ ] *(Kerjakan hanya setelah seluruh 6 halaman P0 lulus QA & deploy stabil)*: ringkasan jumlah kasus terverifikasi per kategori modus dan tren mingguan dari view publik `public_scam_reports`.
