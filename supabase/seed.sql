-- ============================================================
-- TRUSTCHECK — SEED DATA SINTETIS (100% FIKTIF / IDEMPOTENT)
-- Catatan: Semua domain (.invalid) & nomor (0812-0000-xxxx / ****-000x)
-- bersifat sintetis khusus pengujian publik & evaluasi sandbox demo.
-- ============================================================

-- 1. Knowledge Base Pola Modus Penipuan
insert into public.scam_patterns (code, pattern_name, category, severity, indicators, remediation_steps)
values
  (
    'APK_COURIER_01',
    'Kurir Paket & Berkas .APK Palsu',
    'apk_malware',
    'critical',
    '["Ekstensi file instalasi Android (.apk)", "Domain tiruan ekspedisi tidak resmi", "Tekanan batas waktu paket hangus"]'::jsonb,
    '["Jangan instal file .apk dari luar Play Store", "Aktifkan Mode Pesawat jika sudah terlanjur memasang", "Hubungi call center resmi bank & IASC OJK (157)"]'::jsonb
  ),
  (
    'BANK_PHISHING_02',
    'Phishing Perubahan Tarif / Blokir Rekening',
    'phishing_link',
    'critical',
    '["Domain tiruan menyerupai nama bank resmi", "Permintaan pengisian kode OTP atau PIN pada tautan luar", "Ancaman kenaikan biaya admin mendadak"]'::jsonb,
    '["Jangan klik tautan atau isi OTP di luar aplikasi resmi bank", "Konfirmasi langsung ke Halo BCA 1500888 / BRI 1500017 / Mandiri 14000 / BNI 1500046"]'::jsonb
  ),
  (
    'OLSHOP_NO_ESCROW_03',
    'Penipuan Toko Online Non-Rekber / Desakan DP',
    'marketplace_fraud',
    'high',
    '["Harga jauh di bawah kewajaran pasar", "Menolak transaksi lewat rekening bersama atau COD", "Mendesak transfer DP cepat dengan kelangkaan palsu"]'::jsonb,
    '["Wajibkan transaksi melalui marketplace resmi atau video call live unit", "Tunda transfer sebelum identitas dan fisik barang terverifikasi"]'::jsonb
  ),
  (
    'FAKE_CS_REFUND_04',
    'CS Palsu & Jasa Refund Berkedok Admin Resmi',
    'fake_cs',
    'high',
    '["Menghubungi dari komentar media sosial atau nomor WhatsApp pribadi", "Meminta transfer verifikasi atau kode OTP untuk proses refund"]'::jsonb,
    '["Gunakan hanya kanal bantuan di dalam aplikasi resmi", "Blokir pengirim dan laporkan akun tiruan ke kanal resmi platform"]'::jsonb
  ),
  (
    'INVESTMENT_TASK_05',
    'Misi Subscribe / Investasi Imbal Hasil Tidak Wajar',
    'investment_scam',
    'high',
    '["Menjanjikan komisi pasti dalam hitungan menit", "Skema deposit bertingkat yang menahan penarikan dana"]'::jsonb,
    '["Hentikan penyetoran dana tambahan dengan alasan pembukaan blokir akun", "Simpan seluruh bukti transfer dan laporkan ke IASC OJK"]'::jsonb
  ),
  (
    'WA_ACCOUNT_TAKEOVER_06',
    'Pembajakan Kode Verifikasi WhatsApp / OTP',
    'other',
    'high',
    '["Mengaku salah kirim kode SMS 6 digit dan meminta diteruskan", "Menyamar sebagai kontak dekat untuk meminta pinjaman darurat"]'::jsonb,
    '["Jangan pernah membagikan kode OTP 6 digit kepada siapa pun", "Aktifkan Verifikasi Dua Langkah (Two-Step Verification) di WhatsApp"]'::jsonb
  )
on conflict (code) do update
set
  pattern_name = excluded.pattern_name,
  category = excluded.category,
  severity = excluded.severity,
  indicators = excluded.indicators,
  remediation_steps = excluded.remediation_steps;

-- 2. 5 Kasus Awal Sandbox Demo (is_demo = true) — 2 Published + 3 Pending Review
-- Menunjang /reports?scope=demo, /moderation (antrean sandbox), & Reset Demo
insert into public.scam_reports (
  id,
  check_session_id,
  reporter_id,
  input_type,
  masked_identifier,
  identifier_hash,
  summary_excerpt,
  public_summary,
  official_report_draft,
  user_note,
  evidence_image_path,
  category,
  risk_score,
  risk_level,
  indicators,
  public_indicators,
  agent_reasoning,
  tool_trace,
  suggested_action,
  status,
  duplicate_of_id,
  similar_count,
  webhook_dispatched,
  is_demo
)
values
  (
    '11111111-1111-4111-8111-111111111101',
    null,
    null,
    'url',
    'jnt-contoh-palsu[.]invalid/[redacted-path]',
    'demo_hmac_apk_courier_01',
    'Pesan sintetis mengaku kurir paket yang mengarahkan calon penerima mengunduh file Resi_Contoh.apk.',
    'Terindikasi modus kurir ekspedisi palsu dengan tautan unduhan berkas instalasi Android (.apk) pada domain tiruan tidak resmi.',
    '[DRAF LAPORAN INDIKASI — REF DEMO-01] Kategori: File .APK Berbahaya (94/100). Target: jnt-contoh-palsu[.]invalid/[redacted-path].',
    null,
    null,
    'apk_malware',
    94,
    'high',
    '["Ekstensi file .apk", "Domain tiruan ekspedisi", "Tekanan waktu 1 jam"]'::jsonb,
    '["Ekstensi file instalasi Android (.apk)", "Domain tiruan ekspedisi tidak resmi", "Tekanan urgensi paket hangus"]'::jsonb,
    'Indikator teknis objektif (.apk + domain tiruan) memicu Objective Risk Floor >= 75.',
    '[{"tool":"deterministic_extractor","status":"completed","durationMs":11,"summary":"1 URL sintetis diekstrak & di-defang."},{"tool":"probe_url_and_domain","status":"completed","durationMs":34,"summary":"Ekstensi .apk & domain tiruan terdeteksi."}]'::jsonb,
    '{"verificationScript":"Halo, saya tidak membuka tautan atau file aplikasi di luar aplikasi resmi ekspedisi.","recommendedBankChannel":"BCA"}'::jsonb,
    'published_indication',
    null,
    3,
    true,
    true
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    null,
    null,
    'url',
    'tarif-bank-contoh[.]invalid/[redacted-path]',
    'demo_hmac_bank_phishing_02',
    'Pesan sintetis ancaman kenaikan biaya admin bulanan yang mengarahkan ke formulir konfirmasi & OTP.',
    'Terindikasi tautan phishing mengatasnamakan perubahan tarif bank untuk mencuri kredensial login dan kode OTP nasabah.',
    '[DRAF LAPORAN INDIKASI — REF DEMO-02] Kategori: Link Phishing (89/100). Target: tarif-bank-contoh[.]invalid/[redacted-path].',
    null,
    null,
    'phishing_link',
    89,
    'high',
    '["Domain tiruan bank", "Permintaan kode OTP", "Tekanan waktu hari ini"]'::jsonb,
    '["Domain tiruan mengatasnamakan bank", "Permintaan kode OTP / login di luar aplikasi resmi"]'::jsonb,
    'Domain tidak resmi dipadukan permintaan kode OTP memicu Risk Floor >= 75.',
    '[{"tool":"deterministic_extractor","status":"completed","durationMs":9,"summary":"URL di-defang & kata kunci OTP terdeteksi."},{"tool":"probe_url_and_domain","status":"completed","durationMs":32,"summary":"Domain non-resmi menyerupai merek bank."}]'::jsonb,
    '{"verificationScript":"Terima kasih, saya hanya memeriksa perubahan tarif melalui aplikasi resmi bank.","recommendedBankChannel":"BCA"}'::jsonb,
    'published_indication',
    null,
    2,
    true,
    true
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    null,
    null,
    'bank_account',
    'BCA ****-0001',
    'demo_hmac_olshop_dp_03',
    'Penjual direct-chat sintetis menawarkan perangkat jauh di bawah pasar dan mendesak DP 50% tanpa rekber.',
    'Terindikasi pola penipuan jual-beli direct-chat: penawaran harga tidak wajar, penolakan escrow/rekber, serta desakan DP segera.',
    '[DRAF LAPORAN INDIKASI — REF DEMO-03] Kategori: Penipuan Olshop (78/100). Target: BCA ****-0001.',
    'Penjual menolak marketplace resmi dan mendesak DP cepat.',
    null,
    'marketplace_fraud',
    78,
    'high',
    '["Harga jauh di bawah pasar", "Menolak rekber / COD", "Desakan DP 50%"]'::jsonb,
    '["Penawaran harga tidak wajar", "Penolakan transaksi via rekening bersama", "Tekanan DP cepat"]'::jsonb,
    'Rute adaptif melewati probe URL karena tidak ada tautan; sinyal perilaku non-rekber menghasilkan risiko tinggi.',
    '[{"tool":"deterministic_extractor","status":"completed","durationMs":8,"summary":"Nomor rekening dinormalisasi menjadi BCA ****-0001."},{"tool":"probe_url_and_domain","status":"skipped","durationMs":0,"summary":"Dilewati otomatis (tidak ada URL)."}]'::jsonb,
    '{"verificationScript":"Saya hanya bersedia transaksi lewat marketplace resmi atau video call live.","recommendedBankChannel":"BCA"}'::jsonb,
    'pending_review',
    null,
    1,
    false,
    true
  ),
  (
    '11111111-1111-4111-8111-111111111104',
    null,
    null,
    'phone',
    '0812-****-0002',
    'demo_hmac_fake_cs_04',
    'Nomor WhatsApp sintetis mengaku tim refund marketplace dan meminta transfer verifikasi untuk pencairan saldo.',
    'Terindikasi akun CS palsu yang menawarkan bantuan pengembalian dana dengan syarat transfer balik atau berbagi OTP.',
    '[DRAF LAPORAN INDIKASI — REF DEMO-04] Kategori: CS Palsu (84/100). Target: 0812-****-0002.',
    'Menghubungi lewat kolom komentar sosmed lalu mengarahkan ke WA pribadi.',
    null,
    'fake_cs',
    84,
    'high',
    '["Akun CS tidak resmi", "Minta transfer verifikasi refund", "Kontak berawal dari komentar sosmed"]'::jsonb,
    '["Penawaran layanan CS dari kontak pribadi tidak resmi", "Permintaan transfer verifikasi pengembalian dana"]'::jsonb,
    'Pola impersonasi CS refund dengan syarat transfer verifikasi.',
    '[{"tool":"deterministic_extractor","status":"completed","durationMs":10,"summary":"Nomor telepon dinormalisasi menjadi 0812-****-0002."}]'::jsonb,
    '{"verificationScript":"Saya hanya berkomunikasi lewat Pusat Bantuan resmi di dalam aplikasi.","recommendedBankChannel":"E-Wallet"}'::jsonb,
    'pending_review',
    null,
    1,
    false,
    true
  ),
  (
    '11111111-1111-4111-8111-111111111105',
    null,
    null,
    'url',
    'misi-komisi-contoh[.]invalid/[redacted-path]',
    'demo_hmac_task_scam_05',
    'Undangan misi like & subscribe berbayar dengan skema deposit tugas bertingkat yang mengharuskan top-up untuk penarikan.',
    'Terindikasi skema tugas/investasi bodong bermodus komisi mudah yang mensyaratkan deposit bertingkat sebelum dana dapat ditarik.',
    '[DRAF LAPORAN INDIKASI — REF DEMO-05] Kategori: Investasi Bodong (82/100). Target: misi-komisi-contoh[.]invalid/[redacted-path].',
    'Komisi awal cair Rp15.000 lalu diminta deposit Rp500.000 untuk misi berikutnya.',
    null,
    'investment_scam',
    82,
    'high',
    '["Janji komisi instan tidak wajar", "Skema deposit berjenjang", "Tautan pendaftaran non-resmi"]'::jsonb,
    '["Janji komisi instan", "Skema deposit berjenjang untuk pencairan dana"]'::jsonb,
    'Tautan non-resmi disertai pola advance-fee / task scam.',
    '[{"tool":"deterministic_extractor","status":"completed","durationMs":10,"summary":"URL tugas mencurigakan di-defang."},{"tool":"probe_url_and_domain","status":"completed","durationMs":29,"summary":"Domain promosi komisi tidak terkait entitas berizin."}]'::jsonb,
    '{"verificationScript":"Saya tidak mengikuti program misi yang mensyaratkan setoran uang terlebih dahulu.","recommendedBankChannel":"BRI"}'::jsonb,
    'pending_review',
    null,
    1,
    false,
    true
  )
on conflict (id) do update
set
  status = excluded.status,
  similar_count = excluded.similar_count,
  public_summary = excluded.public_summary,
  updated_at = now();
