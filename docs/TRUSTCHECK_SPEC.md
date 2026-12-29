# TrustCheck — Spesifikasi Produk, Keamanan & Teknis Final (v4)

> **Kompetisi:** Tech League 2026 (GDGoC IPB) — Kategori Software Development  
> **Tema:** *Agentic Era: Human-AI Collaboration in the Digital Economy*  
> **Timeline Kritis:** Pendaftaran Reguler Tutup `4 Januari 2027 (23.59 WIB)` · Submit Preliminary `6 Januari 2027 (23.59 WIB)` · QR Poster Aktif Minimal Hingga `19 Januari 2027 (23.59 WIB)`  
> **Stack Final:** Next.js (App Router) + TypeScript + Tailwind CSS + Supabase (PostgreSQL, Auth, Storage) + Gemini API (`@google/genai`, model aktif via `.env` `GEMINI_MODEL`) + Webhook Discord/Telegram → Deploy ke Render (`onrender.com`)

---

## 1. Product Requirement Document (PRD)

### 1.1 Masalah Utama, 1 Target Pelanggan Utama & Nilai Ekonomi Digital (Bobot 20%)
- **Masalah Utama:** Maraknya penipuan pada transaksi belanja langsung (*direct-chat*) di Indonesia—mulai dari file `.apk` berkedok resi kurir, tautan *phishing* bank, hingga olshop fiktif yang memaksa transfer DP tanpa rekber—menyebabkan kerugian finansial konsumen dan meruntuhkan kepercayaan terhadap ekosistem belanja online/UMKM.
- **1 Target Pelanggan Utama (*Primary Persona*):** **Pembeli Online Transaksi Langsung (*Direct-Chat* via WhatsApp, Instagram, Facebook Marketplace, atau non-rekber)** yang butuh verifikasi cepat sebelum mengklik tautan atau mentransfer uang.
- **Perluasan (*Secondary / Roadmap*):** **Admin UMKM / Toko Online** untuk memverifikasi bukti transfer editan dan tautan komplain mencurigakan.
- **Narasi Dampak Ekonomi Digital:** TrustCheck berperan sebagai ***pre-transaction trust layer*** (lapisan verifikasi sebelum uang berpindah)—mencegah uang konsumen hilang ke penipu sekaligus menjaga rasa aman masyarakat agar tetap percaya bertransaksi dengan pelaku UMKM jujur.
- **Prinsip Produk:** Website tetap bernilai sebagai sistem pencatatan & pencarian indikasi penipuan meskipun tanpa AI; AI Agent bekerja secara **otonom & adaptif** merencanakan dan memanggil *tools*, sementara **keputusan kritis dan eksekusi permanen tetap berada di tangan manusia (*Human-in-the-Loop*)**.

### 1.2 Daftar Aktor Sistem (Manusia & Sistem Eksternal)
| Aktor | Peran & Batasan Akses |
| :--- | :--- |
| **1. Tamu (`Guest / Anon`)** | Memeriksa teks chat, tautan, nomor HP/rekening, upload screenshot (≤ 3 MB), mencoba 4 kasus demo 1-klik, klik *Tandai Aman*, dan mengakses *Mode Darurat 5 Menit* tanpa login. Dilindungi signed cookie `trustcheck_guest_sid`. Tidak bisa menerbitkan laporan ke antrean moderasi publik sebelum login. |
| **2. Pengguna Terdaftar (`User` & `Demo User`)** | Semua hak Tamu + akses `/history` + dapat melakukan **Approve & Ajukan Laporan** (memicu *Post-Approval Agent* + draf laporan resmi siap salin + Webhook) + opsional unggah screenshot bukti ke storage privat. |
| **3. Moderator Demo (`demo_moderator`)** | Akun 1-klik khusus juri & evaluasi di `/moderation` (`Approve Publish / Merge Duplicate / Dismiss` + `Reset Demo`). Terisolasi ketat oleh RLS **hanya untuk baris `is_demo = true`**—nol akses ke data pengguna asli. |
| **4. Moderator Produksi (`moderator`)** | Memoderasi laporan nyata (`is_demo = false`), meninjau bukti privat screenshot, dan memutuskan publikasi indikasi ke `/reports`. |
| **5. AI Agent (`TrustCheck Agent`)** | Aktor sistem otonom yang menyusun rencana pemeriksaan (`agent_plan`), memilih *tool* secara adaptif, mengalirkan proses lewat SSE, menyusun draf laporan & skrip balasan, serta mengeksekusi bundel pasca-approval. |
| **6. Layanan Eksternal (Discord / Telegram Webhook)** | Kanal penerima notifikasi moderasi bebas-PII secara *real-time* yang hanya dipicu **setelah** manusia menyetujui pengiriman laporan atau keputusan moderasi. |

### 1.3 Daftar Halaman (5 P0 Wajib + 1 Halaman Privasi + 1 Bonus P1)
1. **`/` — Beranda & Meja Bedah Forensik (P0):** Hero *Exploded Phone Forensic* (Pendekatan C) + input pill cepat + ruang kerja bedah bukti di bawahnya (4 tab input, 4 demo 1-klik, rencana agen + live SSE trace, skor & anatomi bukti, klarifikasi adaptif, Skrip Balas, Darurat 5 Menit, HITL Approve + Draf Laporan Resmi Siap Salin).
2. **`/reports` — Arsip Laporan Publik Terverifikasi (P0):** Membaca dari view read-only `public_scam_reports` (bebas PII), filter kategori, dan pencarian aman berbasis HMAC server-side.
3. **`/moderation` — Antrean Moderasi Lapis 2 (P0):** Khusus `moderator` & `demo_moderator`; daftar `pending_review`, amplop screenshot buram (*click-to-reveal*), jejak agen + kandidat duplikat, tombol `Approve Publish / Merge Duplicate / Dismiss`, dan `Reset Demo`.
4. **`/history` — Riwayat Pemeriksaan Pribadi (P0):** Khusus user login; daftar kronologis `check_sessions` beserta statusnya agar bisa dibuka ulang.
5. **`/login` — Masuk, Daftar & 1-Klik Akun Demo (P0):** Supabase Auth + 1-klik `Demo User` & `Demo Moderator` (kredensial dicantumkan di `README.md`).
6. **`/privacy` — Privasi, Disclaimer UU PDP & Batasan Sistem (P0 Ringkas):** Menjelaskan prinsip *indikasi awal bukan vonis hukum*, masking/HMAC-SHA256, penyimpanan opt-in screenshot, dan panduan penggunaan data sintetis.
7. **`/dashboard` — Statistik Tren Modus (P1 Bonus):** Dikerjakan hanya setelah seluruh P0 lulus QA & deploy stabil.

### 1.4 Ruang Lingkup Fitur P0 Wajib
| ID | Fitur | Deskripsi & Nilai Lomba |
| :--- | :--- | :--- |
| **P0.1** | **Multi-Input + Screenshot (≤ 3 MB) + 4 Kasus Demo 1-Klik** | Input pesan WA, tautan, nomor/rekening, upload screenshot multipart (`JPG/PNG/WEBP ≤ 3 MB`), plus 4 kasus demo 1-klik (`.apk Kurir`, `Phishing Bank`, `Olshop Non-Rekber`, `Klarifikasi Adaptif AI`). |
| **P0.2** | **Adaptive AI Agent + Visible Plan (`agent_plan`) + Live SSE + Fallback** | Agen menampilkan rencana singkat (`Rencana: ...`) lalu memilih *tool* berbeda sesuai jenis bukti (bukan pipeline statis 4 langkah!), mengalirkan log SSE *real-time*, dan otomatis jatuh ke *deterministic fallback* jika kuota/API Gemini padat. |
| **P0.3** | **Human-in-the-Loop 2 Lapis + Post-Approval Agent + Webhook + Draf Laporan Resmi** | Setelah manusia klik **Approve & Laporkan**, agen menyimpan laporan, menautkan kandidat duplikat, menyusun **Draf Laporan Resmi Siap Salin** (format ringkas siap tempel ke kanal pengaduan IASC OJK / bank), dan menembak **Webhook Discord/Telegram** bebas-PII ke moderator. |
| **P0.4** | **Skrip Verifikasi & Protokol Darurat 5 Menit** | Balasan sopan 1-klik salin untuk menguji pengirim, plus checklist darurat spesifik bank/e-wallet (`BCA, BRI, Mandiri, BNI, E-Wallet`) lengkap dengan nomor resmi & rujukan IASC OJK. |
| **P0.5** | **Privasi, Anti-Fitnah & Ketahanan Traffic QR Poster** | HMAC-SHA256, masking deterministik, URL *defanging*, PII Redactor, isolasi `demo_moderator`, rate limit Supabase, respons cadangan demo untuk ribuan voter QR, dan *keep-alive cron* Supabase hingga 19 Jan 2027. |

---

## 2. Arsitektur Sistem & Siklus AI Agent Adaptif

```mermaid
flowchart LR
    UI["Next.js App Router UI\n(Desktop + Mobile 390px + SSE Viewer)"] -->|POST /api/checks SSE| API["Next.js API Routes\n(runtime=nodejs, maxDuration=60)"]
    API -->|Regex + HMAC + URL Probe + PII Redactor| DET["Deterministic Security Engine\n(Zero-LLM Extraction)"]
    API -->|Adaptive Planning + Function Calling + Vision| GEMINI["Gemini API (@google/genai)\nprocess.env.GEMINI_MODEL + Fallback"]
    API -->|Service Role + Verified Auth/Cookie| DB[("Supabase PostgreSQL\nRLS + Read-Only View + Keep-Alive")]
    API -->|Opt-in Private Upload <= 3MB| ST[("Supabase Storage\nPrivate Bucket: evidence-images")]
    API -->|Post-Approval Action| HOOK["Discord / Telegram Webhook\n(Notifikasi Moderator Bebas-PII)"]
```

### 2.1 Aturan Model Gemini (`GEMINI_MODEL`)
- **Jangan hardcode nama model di kode.** Baca selalu dari `process.env.GEMINI_MODEL`.
- Sebelum deploy pertama, tim **wajib memverifikasi daftar model aktif** langsung di Google AI Studio memakai API Key proyek tim (misal lewat uji 1 request) dan mencatat ID model aktif yang dipakai di `.env` dan proposal.

### 2.2 Perencanaan Terlihat & Percabangan Tool Adaptif (Anti-Pipeline Statis)
Sebelum/saat mengeksekusi *tool*, backend mengalirkan event `agent_plan` ke UI sehingga juri melihat agen benar-benar **memilih rute berdasarkan jenis bukti**:
- **Rute A (Input Teks + URL / `.apk`):** `deterministic_extractor` → `probe_url_and_domain` → `search_similar_reports` → `compose_assessment_and_actions` *(dengan Objective Risk Floor ≥ 75 jika `.apk` / typosquatting terdeteksi)*.
- **Rute B (Input Nomor HP / Rekening Saja, Tanpa Kronologi & 0 Match di DB):** `deterministic_extractor` → `search_similar_reports` (0 hasil) → **`request_clarification`** *(berhenti, meminta 2 pertanyaan klarifikasi ke user, tidak mengarang skor!)*.
- **Rute C (Input Screenshot Chat/Bukti Transfer ≤ 3 MB):** `vision_evidence_extract` → `deterministic_extractor` → (kondisional `probe_url_and_domain` jika ada URL di gambar) → `search_similar_reports` → `compose_assessment_and_actions`.

### 2.3 Eksekusi Pasca-Approval Manusia (*Post-Approval Agent*)
Saat user klik **Approve & Laporkan ke Moderator** (`POST /api/reports`):
1. Ambil seluruh skor, hash, dan indikator secara otoritatif dari `check_sessions` server (anti-spoofing).
2. Tulis laporan ke `scam_reports` (`pending_review`), unggah screenshot privat jika *opt-in*, dan tautkan `duplicate_of_id` bila ada kandidat ber-HMAC sama.
3. Susun **Draf Laporan Resmi Siap Salin** (`official_report_draft`)—teks terstruktur buatan sistem berisi kronologi tersamar, kategori indikasi, target tersamar, dan daftar bukti siap tempel ke kanal pengaduan resmi (IASC OJK / *call center* bank) tanpa mengklaim integrasi API eksternal fiktif.
4. Kirim notifikasi **Webhook Discord / Telegram** bebas-PII ke kanal moderator (`[DEMO SANDBOX]` bila dari akun demo) dan tulis ke `audit_actions`.

### 2.4 Ketahanan Demo & Traffic QR Poster (Aktif Minimal s.d. 19 Januari 2027)
- **Keep-Alive Render + Supabase:** Jadwalkan *ping* ringan berkala (misal UptimeRobot / cron gratis tiap 10–14 menit ke `GET /api/health` yang melakukan query ringan `select 1`) agar layanan Render gratis tidak *cold-start* saat juri/voter membuka QR poster sekaligus menjaga project Supabase tier gratis tidak otomatis *paused* hingga penutupan voting **19 Januari 2027 (23.59 WIB)**. *(Tim wajib memverifikasi kebijakan idle/pause terbaru di dashboard Render & Supabase.)*
- **Anti-Gagal Saat Voter QR Membludak:**
  - 4 kasus demo 1-klik memiliki respons cadangan terverifikasi di server dan dikecualikan dari limit ketat per-IP kampus.
  - Jika kuota API Gemini gratis habis/timeout, sistem otomatis jatuh ke `fallback_deterministic` (`probe_url_and_domain` + `scam_patterns` + `search_similar_reports`) dengan label transparan `analysis_mode: "fallback_deterministic"` sehingga aplikasi **tetap 100% fungsional untuk tamu & juri**.

### 2.5 Privasi, Anti-Prompt Injection & Kebijakan UU PDP
1. **Isolasi Data vs Instruksi:** Seluruh konten terduga penipu dibungkus `<untrusted_suspect_content>...</untrusted_suspect_content>`.
2. **Ekstraksi & Masking Deterministik (Zero-LLM):** Regex + normalizer + HMAC-SHA256 di server (`phone`: `0812-****-7891`, `bank_account`: `BCA ****-4190`, `url`: `jnt-cek-paket[.]xyz/[redacted-path]`).
3. **PII Redactor Publik:** Menyamarkan ulang nomor HP, rekening 10–16 digit, email, dan `@handle` sebelum masuk kolom publik.
4. **Objective-Only Risk Floor (≥ 75):** Hanya aktif untuk indikator teknis objektif (`.apk`, domain *typosquatting* resmi, *redirect* berbahaya), bukan dari jumlah laporan komunitas semata.
5. **Banner Data Sintetis:** Seluruh pengujian publik & seed awal wajib 100% data fiktif/sintetis (`0812-0000-0001`, `contoh-kurir-palsu.invalid`).

---

## 3. Skema Database Supabase (PostgreSQL v4 — Production-Hardened)

```sql
-- ============================================================
-- TRUSTCHECK — SUPABASE POSTGRESQL SCHEMA v4 (PRODUCTION-HARDENED)
-- ============================================================

create schema if not exists private;
grant usage on schema private to authenticated;

-- 1. Profil Pengguna & Isolasi Role Demo vs Produksi
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default 'Pengguna TrustCheck',
  role text not null default 'user' check (role in ('user', 'moderator', 'demo_moderator')),
  is_demo_account boolean not null default false,
  created_at timestamptz not null default now()
);

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, role, is_demo_account)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    'user',
    false
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create or replace function private.is_real_moderator()
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'moderator'
      and is_demo_account = false
  );
$$;

create or replace function private.is_demo_moderator()
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'demo_moderator'
      and is_demo_account = true
  );
$$;

revoke execute on function private.is_real_moderator() from public, anon, authenticated;
grant execute on function private.is_real_moderator() to authenticated;
revoke execute on function private.is_demo_moderator() from public, anon, authenticated;
grant execute on function private.is_demo_moderator() to authenticated;

-- 2. Pola Modus Penipuan (Knowledge Base)
create table public.scam_patterns (
  id bigint generated always as identity primary key,
  code text not null unique,
  pattern_name text not null,
  category text not null check (
    category in ('phishing_link', 'apk_malware', 'marketplace_fraud', 'fake_cs', 'investment_scam', 'other')
  ),
  severity text not null check (severity in ('low', 'medium', 'high', 'critical')),
  indicators jsonb not null default '[]'::jsonb,
  remediation_steps jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 3. Sesi Pemeriksaan Server-Side (Mendukung agent_plan, Klarifikasi & Guest Cookie)
create table public.check_sessions (
  id uuid primary key default gen_random_uuid(),
  parent_check_id uuid references public.check_sessions (id) on delete set null,
  user_id uuid references public.profiles (id) on delete set null,
  guest_session_hash text,
  input_type text not null check (input_type in ('url', 'phone', 'bank_account', 'message', 'screenshot')),
  masked_identifier text not null,
  identifier_hash text not null,
  summary_excerpt text not null,
  public_summary text not null,
  category text not null check (
    category in ('phishing_link', 'apk_malware', 'marketplace_fraud', 'fake_cs', 'investment_scam', 'other', 'unknown')
  ),
  needs_clarification boolean not null default false,
  clarification_questions jsonb not null default '[]'::jsonb,
  risk_score integer check (risk_score is null or (risk_score >= 0 and risk_score <= 100)),
  risk_level text not null check (risk_level in ('insufficient_data', 'low', 'medium', 'high')),
  indicators jsonb not null default '[]'::jsonb,
  public_indicators jsonb not null default '[]'::jsonb,
  agent_plan jsonb not null default '[]'::jsonb,
  agent_reasoning text not null,
  tool_trace jsonb not null default '[]'::jsonb,
  suggested_action jsonb not null default '{}'::jsonb,
  analysis_mode text not null default 'gemini_agent' check (analysis_mode in ('gemini_agent', 'fallback_deterministic', 'demo_cached')),
  suggested_duplicate_of_id uuid,
  session_status text not null default 'checked' check (
    session_status in ('needs_clarification', 'checked', 'submitted_report', 'marked_safe', 'emergency_triggered')
  ),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  constraint check_sessions_score_consistency check (
    (needs_clarification = true and risk_level = 'insufficient_data' and risk_score is null)
    or (needs_clarification = false and risk_level in ('low', 'medium', 'high') and risk_score is not null)
  )
);

create index check_sessions_parent_id_idx on public.check_sessions (parent_check_id);
create index check_sessions_user_id_created_idx on public.check_sessions (user_id, created_at desc);
create index check_sessions_guest_hash_idx on public.check_sessions (guest_session_hash);
create index check_sessions_identifier_hash_demo_idx on public.check_sessions (identifier_hash, is_demo);

-- 4. Laporan Kasus (Server-Only Insert dari check_sessions)
create table public.scam_reports (
  id uuid primary key default gen_random_uuid(),
  check_session_id uuid unique references public.check_sessions (id) on delete set null,
  reporter_id uuid references public.profiles (id) on delete set null,
  input_type text not null check (input_type in ('url', 'phone', 'bank_account', 'message', 'screenshot')),
  masked_identifier text not null,
  identifier_hash text not null,
  summary_excerpt text not null,
  public_summary text not null,
  official_report_draft text,
  user_note text,
  evidence_image_path text,
  category text not null check (
    category in ('phishing_link', 'apk_malware', 'marketplace_fraud', 'fake_cs', 'investment_scam', 'other')
  ),
  risk_score integer not null check (risk_score >= 0 and risk_score <= 100),
  risk_level text not null check (risk_level in ('low', 'medium', 'high')),
  indicators jsonb not null default '[]'::jsonb,
  public_indicators jsonb not null default '[]'::jsonb,
  agent_reasoning text not null,
  tool_trace jsonb not null default '[]'::jsonb,
  suggested_action jsonb not null default '{}'::jsonb,
  status text not null default 'pending_review' check (
    status in ('pending_review', 'published_indication', 'merged_duplicate', 'dismissed')
  ),
  duplicate_of_id uuid references public.scam_reports (id) on delete set null,
  similar_count integer not null default 1 check (similar_count >= 1),
  webhook_dispatched boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index scam_reports_reporter_id_idx on public.scam_reports (reporter_id);
create index scam_reports_duplicate_of_id_idx on public.scam_reports (duplicate_of_id);
create index scam_reports_identifier_hash_demo_idx on public.scam_reports (identifier_hash, is_demo);
create index scam_reports_status_demo_created_idx on public.scam_reports (status, is_demo, created_at desc);
create index scam_reports_category_idx on public.scam_reports (category);

-- 5. Audit Trail Permanen (ON DELETE SET NULL)
create table public.audit_actions (
  id bigint generated always as identity primary key,
  report_id uuid references public.scam_reports (id) on delete set null,
  check_session_id uuid references public.check_sessions (id) on delete set null,
  actor_id uuid references public.profiles (id) on delete set null,
  actor_role text not null check (actor_role in ('guest', 'user', 'moderator', 'demo_moderator')),
  decision text not null check (
    decision in (
      'submit_report',
      'mark_safe_false_positive',
      'approve_publish',
      'merge_duplicate',
      'dismiss_false_positive',
      'trigger_emergency_mode',
      'webhook_dispatched'
    )
  ),
  note text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create index audit_actions_report_id_idx on public.audit_actions (report_id);
create index audit_actions_check_session_id_idx on public.audit_actions (check_session_id);
create index audit_actions_actor_id_idx on public.audit_actions (actor_id);

-- 6. Rate Limiting Serverless-Safe
create table public.rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  hit_count integer not null default 1 check (hit_count >= 1)
);

-- Public Read-Only View (Bebas PII)
create or replace view public.public_scam_reports as
select
  id,
  input_type,
  masked_identifier,
  category,
  risk_score,
  risk_level,
  public_summary,
  public_indicators,
  similar_count,
  is_demo,
  created_at
from public.scam_reports
where status = 'published_indication';

revoke all on public.public_scam_reports from public, anon, authenticated;
grant select on public.public_scam_reports to anon, authenticated;

-- RLS Strict Isolation
alter table public.profiles enable row level security;
alter table public.scam_patterns enable row level security;
alter table public.check_sessions enable row level security;
alter table public.scam_reports enable row level security;
alter table public.audit_actions enable row level security;
alter table public.rate_limits enable row level security;

revoke all on public.rate_limits from public, anon, authenticated;
revoke insert, update, delete on public.profiles from anon, authenticated;
revoke insert, update, delete on public.check_sessions from anon, authenticated;
revoke insert, update, delete on public.scam_reports from anon, authenticated;
revoke insert, update, delete on public.audit_actions from anon, authenticated;
revoke select on public.profiles from anon;
revoke select on public.check_sessions from anon;
revoke select on public.scam_reports from anon;
revoke select on public.audit_actions from anon;

create policy profiles_select_authenticated on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select private.is_real_moderator()));

create policy scam_patterns_public_read on public.scam_patterns
  for select to anon, authenticated
  using (true);

create policy check_sessions_select_owner on public.check_sessions
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy scam_reports_select_authenticated on public.scam_reports
  for select to authenticated
  using (
    reporter_id = (select auth.uid())
    or (select private.is_real_moderator())
    or ((select private.is_demo_moderator()) and is_demo = true)
  );

create policy audit_actions_select_authenticated on public.audit_actions
  for select to authenticated
  using (
    actor_id = (select auth.uid())
    or (select private.is_real_moderator())
    or ((select private.is_demo_moderator()) and is_demo = true)
  );
```

---

## 4. API Contract Final (Next.js App Router, `runtime = "nodejs"`)

| Endpoint | Method | Akses | Ringkasan Kontrak |
| :--- | :--- | :--- | :--- |
| `/api/health` | `GET` | Publik | Keep-alive Supabase ringan (`select 1`) + status layanan. |
| `/api/checks` | `POST` | Guest / Auth | `multipart/form-data` (teks + `image ≤ 3 MB` + `demo_preset_id` + `parent_check_id`). Streaming SSE: `agent_plan` → `tool_start` → `tool_result` → `needs_clarification` / `final_result`. Cookie tamu `trustcheck_guest_sid`. |
| `/api/checks/[id]/mark-safe` | `POST` | Owner (Cookie/Auth) | Tandai sesi sebagai `marked_safe` (*false positive*) + audit log. |
| `/api/checks/[id]/emergency` | `POST` | Owner (Cookie/Auth) | Aktifkan *Mode Darurat 5 Menit* spesifik bank/e-wallet + audit log. |
| `/api/reports` | `POST` | Authenticated | Kirim `check_id` + `user_note` + opsional screenshot → simpan `scam_reports`, hasilkan `official_report_draft` siap salin, tembak **Webhook Discord/Telegram**, tulis audit log. |
| `/api/reports` | `GET` | Publik | Baca dari `public_scam_reports`, filter `?category=&q=&scope=`, pencarian aman via HMAC server-side. |
| `/api/history` | `GET` | Authenticated | Daftar riwayat `check_sessions` milik user login. |
| `/api/reports/[id]/review` | `PATCH` | `moderator` / `demo_moderator` | Keputusan `approve_publish \| merge_duplicate \| dismiss_false_positive` + update webhook + audit log. |
| `/api/demo/auth` | `POST` | Publik | Login 1-klik `demo_user` atau `demo_moderator`. |
| `/api/demo/reset` | `POST` | `demo_moderator` / `moderator` | Reset hanya baris `is_demo = true` ke 5 kasus fiktif awal. |

---

## 5. Skenario Video Demo 1-Take (90 Detik – 2,5 Menit)

> Wajib **1-take berkelanjutan** (≥ 720p, 90 detik–3 menit, data sintetis, aplikasi versi *live* yang sama dengan URL Render).

1. **0:00 – 0:20 (Pembuka & Masalah):** Buka URL *live* **TrustCheck** tanpa login → perlihatkan Hero *Exploded Phone Forensic* → klik 1-klik demo **`.apk Kurir`** → perlihatkan **Rencana Agen (`agent_plan`)** & **SSE Tool Calling** berjalan *real-time* (`deterministic_extractor` → `probe_url_and_domain` → `search_similar_reports` → `compose_assessment_and_actions`).
2. **0:20 – 0:50 (Anatomi Bukti & Prompt Injection):** Tunjukkan skor **94/100 (Risk Floor ≥ 75)**, URL di-*defang*, *prompt injection* terkarantina, dan **Skrip Balas** / **Darurat 5 Menit**.
3. **0:50 – 1:25 (Alur Adaptif Berbeda — Klarifikasi):** Klik demo **`Klarifikasi Adaptif AI`** (hanya nomor HP tanpa kronologi) → tunjukkan agen memilih rute berbeda (`request_clarification`, tanpa *probe URL* dan tidak mengarang skor) → isi jawaban singkat → skor dihitung ulang adaptif.
4. **1:25 – 2:15 (Human-in-the-Loop + Webhook + Moderasi):** Login 1-klik **`Demo User`** → klik **Approve & Laporkan ke Moderator** → tunjukkan **Draf Laporan Resmi Siap Salin** & **Notifikasi Webhook Discord/Telegram masuk secara nyata** → pindah 1-klik **`Demo Moderator`** → buka `/moderation`, klik **Approve Publish** → buka `/reports` untuk membuktikan laporan terbit bebas-PII.

---

## 6. Kelengkapan Proposal, Berkas Lomba & Pembagian Kerja

### 6.1 Checklist Wajib Proposal & Pitch Deck (Sesuai Guidebook)
- **Format Proposal:** PDF ≤ 10 MB, maks. **10 halaman isi** (di luar Cover template resmi, Daftar Pustaka IEEE maks. 1 hal, Lampiran maks. 5 hal memuat 3–6 screenshot aplikasi live + kode ≤ 10 baris/blok Courier New 10pt), Times New Roman 14/12, spasi 1,5, rata kiri-kanan, A4, margin 4-3-3-3.
- **Data Fakta Lapangan:** Tim wajib mengambil angka resmi kasus penipuan digital Indonesia dari sumber valid (misal laporan resmi **OJK / Indonesia Anti-Scam Centre (IASC)** atau **Komdigi / Patroli Siber**) dan menyitirnya dalam format **IEEE** (dilarang mengarang statistik).
- **Tabel Perbandingan Solusi Eksisting:** Bandingkan **TrustCheck** vs *CekRekening.id*, *GetContact*, dan *VirusTotal* (keunggulan: multi-input WA+URL+Screenshot+Rekening dalam satu tempat, AI Agent adaptif + klarifikasi, *Human-in-the-Loop* + draf laporan resmi + protokol darurat 5 menit).
- **Tolok Ukur Keberhasilan & Roadmap:** Metrik terukur (waktu cek < 5 detik, akurasi deteksi pola `.apk`/phishing deterministik, 0% kebocoran PII publik) + roadmap pasca-lomba (ekspansi Admin UMKM, bot WA resmi, integrasi kanal pelaporan).
- **Daftar Library & Lisensi (Wajib di Pitch Deck & README):** Next.js (MIT), React (MIT), Tailwind CSS (MIT), `@google/genai` (Apache-2.0), `@supabase/supabase-js` (MIT), `lucide-react` (ISC), TypeScript (Apache-2.0).
- **Deklarasi AI:** Wajib dicantumkan jujur di **Surat Pernyataan Orisinalitas**, **Proposal Teknis**, dan **Pitch Deck** (termasuk penggunaan AI untuk *coding assistant*, *debugging*, dan generasi aset visual).
- **Format Penamaan Berkas:**
  - `SoftDev_NamaTim_NamaKetua_Proposal.pdf`
  - `SoftDev_NamaTim_NamaKetua_Poster.png` *(4:5, 1080×1350, QR Code tanpa login aktif s.d. 19 Jan 2027)*
  - `SoftDev_NamaTim_NamaKetua_PitchDeck.pdf` *(jika lolos Top 5 Final, deadline 16 Jan 2027)*

### 6.2 Pembagian Peran Tim (Saran Cepat 3–4 Orang)
| Peran | Tanggung Jawab Utama |
| :--- | :--- |
| **Lead / Backend & AI** | Setup Supabase (SQL v4 + keep-alive), `POST /api/checks` (SSE + Gemini + fallback), `POST /api/reports` + Webhook Discord/Telegram, deploy Render (`onrender.com`). |
| **Frontend & UI/UX** | Implementasi `desain.md` v5 (*Exploded Phone Forensic* Pendekatan C) di `/`, `/reports`, `/moderation`, `/history`, `/login`, `/privacy` (Desktop + Mobile 390px). |
| **Produk, Proposal & QA** | Administrasi daftar (sebelum 4 Jan!), riset data OJK/IASC (IEEE), tulis Proposal 10 hal, `README.md` 9 poin, Surat Orisinalitas, QA *smoke test* HP & laptop. |
| **Visual, Poster & Video** | Desain Poster 4:5 + QR Code, rekam Video Demo 1-take (90 detik–2,5 menit) dari URL *live* Render. |
