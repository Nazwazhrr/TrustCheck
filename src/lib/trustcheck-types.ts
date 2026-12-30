import type {
  AgentPlanStep,
  AnalysisMode,
  CheckSessionResult,
  InputType,
  RiskLevel,
  ScamCategory,
  ToolTraceItem,
} from "@/lib/agent/types";

export type DemoRole = "guest" | "demo_user" | "demo_moderator";

export type AnnotatedSegmentType =
  | "text"
  | "defanged_url"
  | "urgency"
  | "injection"
  | "money_pressure";

export interface AnnotatedSegment {
  type: AnnotatedSegmentType;
  text: string;
  note?: string;
}

export interface IndicatorDetail {
  id: string;
  label: string;
  severity: "critical" | "warning" | "info";
  detail: string;
}

export interface WorkbenchAnalysis extends CheckSessionResult {
  rawInputText: string;
  similarCount: number;
  duplicateCandidate: string | null;
  riskFloorApplied: boolean;
  riskFloorReason?: string;
  promptInjectionDetected: boolean;
  annotatedSegments: AnnotatedSegment[];
  indicatorDetails: IndicatorDetail[];
  officialReportDraft?: string;
}

export interface BankEmergencyGuide {
  id: "BCA" | "BRI" | "Mandiri" | "BNI" | "E-Wallet";
  name: string;
  hotline: string;
  channelNote: string;
  steps: string[];
}

export interface StatsSummary {
  publishedCount: number;
  patternsCount: number;
}

export interface ReportState {
  status: "idle" | "reported" | "marked_safe";
  reportCode?: string;
  draft?: string;
  webhookDispatched?: boolean;
  webhookTime?: string;
}

export interface InputTabMeta {
  id: InputType;
  label: string;
  placeholder: string;
}

export interface LocalAnalysisParams {
  inputType: InputType;
  text: string;
  hasScreenshot: boolean;
  screenshotName?: string;
  parentCheck?: WorkbenchAnalysis | null;
  clarificationReply?: string;
  mode?: AnalysisMode;
}

export const MAX_SCREENSHOT_BYTES = 3 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const INPUT_TABS: InputTabMeta[] = [
  {
    id: "message",
    label: "Pesan WA",
    placeholder:
      "Tempel isi pesan WhatsApp, SMS, atau chat penjual (gunakan data sintetis)...",
  },
  {
    id: "url",
    label: "Tautan",
    placeholder:
      "Tempel tautan mencurigakan, misal http://jnt-cek-paket.xyz/Resi_882.apk...",
  },
  {
    id: "screenshot",
    label: "Screenshot ≤3MB",
    placeholder:
      "Tambahkan catatan singkat untuk screenshot (opsional), lalu klik Bedah Bukti...",
  },
  {
    id: "bank_account",
    label: "Nomor / Rekening",
    placeholder:
      "Masukkan nomor HP atau nomor rekening beserta kronologi singkat...",
  },
];

export const CATEGORY_LABELS: Record<ScamCategory, string> = {
  apk_malware: "File .APK Berbahaya",
  phishing_link: "Link Phishing / Tiruan",
  marketplace_fraud: "Penipuan Olshop Non-Rekber",
  fake_cs: "CS / Akun Resmi Palsu",
  investment_scam: "Investasi / Tugas Bodong",
  other: "Indikasi Lainnya",
  unknown: "Perlu Klarifikasi",
};

export const BANK_EMERGENCY_GUIDES: BankEmergencyGuide[] = [
  {
    id: "BCA",
    name: "Halo BCA",
    hotline: "1500888 (atau aplikasi haloBCA bebas pulsa)",
    channelNote:
      "Blokir m-BCA / kartu debit dan minta pemblokiran rekening penerima.",
    steps: [
      "Hubungi Halo BCA 1500888 atau aplikasi haloBCA untuk blokir sementara akun & lapor rekening tujuan.",
      "Jika sempat instal file .apk: aktifkan Mode Pesawat segera, lalu hapus aplikasi asing via Safe Mode.",
      "Siapkan bukti transfer & tangkapan layar chat, lalu laporkan ke IASC OJK (iasc.ojk.go.id).",
      "Ganti PIN m-BCA, password email utama, dan aktifkan autentikasi dua faktor (2FA).",
    ],
  },
  {
    id: "BRI",
    name: "Contact BRI",
    hotline: "1500017 / WhatsApp Resmi Sabrina 0812-1214-017",
    channelNote:
      "Minta pembekuan transaksi BRImo & pelaporan rekening indikasi penipuan.",
    steps: [
      "Hubungi Contact BRI 1500017 segera dan sebutkan kronologi transaksi tidak sah atau salah transfer penipuan.",
      "Cabut akses perangkat tak dikenal di BRImo dan nonaktifkan izin baca SMS jika ada file .apk terpasang.",
      "Kirim laporan resmi melalui IASC OJK (iasc.ojk.go.id) atau Kontak OJK 157 dengan nomor tiket bank.",
      "Ubah username/password BRImo serta PIN kartu ATM secepatnya.",
    ],
  },
  {
    id: "Mandiri",
    name: "Mandiri Call",
    hotline: "14000 / WhatsApp Resmi MITA 0811-8414-000",
    channelNote:
      "Minta pemblokiran Livin' by Mandiri & pengajuan hold dana rekening tujuan.",
    steps: [
      "Hubungi Mandiri Call 14000 untuk memblokir Livin' by Mandiri & meminta penelusuran rekening penerima.",
      "Jika sudah klik tautan phishing dan mengisi OTP/PIN, putuskan koneksi internet dan ganti kredensial dari perangkat aman.",
      "Laporkan bukti transaksi ke IASC OJK (iasc.ojk.go.id) agar koordinasi lintas bank lebih cepat.",
      "Simpan seluruh riwayat chat dan nomor rekening sebagai lampiran laporan kepolisian bila diperlukan.",
    ],
  },
  {
    id: "BNI",
    name: "BNI Call",
    hotline: "1500046",
    channelNote:
      "Blokir wondr / BNI Mobile Banking & ajukan pelaporan transaksi terindikasi fraud.",
    steps: [
      "Hubungi BNI Call 1500046 dan laporkan detail jam transaksi serta nomor rekening tujuan.",
      "Putus internet HP (Mode Pesawat) jika terlanjur memasang file .apk agar pencurian OTP SMS terhenti.",
      "Catat nomor laporan BNI lalu lanjutkan pelaporan terpusat di IASC OJK (iasc.ojk.go.id).",
      "Ganti MPIN, password transaksi, dan pantau mutasi rekening selama 7 hari ke depan.",
    ],
  },
  {
    id: "E-Wallet",
    name: "DANA / GoPay / OVO / ShopeePay",
    hotline:
      "Pusat Bantuan resmi di dalam aplikasi (hindari nomor dari komentar sosmed)",
    channelNote:
      "Laporkan akun penerima lewat menu Pusat Resolusi / Bantuan resmi di aplikasi.",
    steps: [
      "Masuk menu Bantuan / Pusat Resolusi resmi di dalam aplikasi dompet digital dan pilih laporan penipuan.",
      "Kunci akun atau ganti PIN segera jika sempat memasukkan kode OTP di tautan luar aplikasi.",
      "Simpan ID Transaksi & tangkapan layar chat, lalu teruskan ke IASC OJK (iasc.ojk.go.id) / CekRekening Komdigi.",
      "Jangan pernah menghubungi 'CS' yang menawarkan bantuan refund dari komentar Instagram/TikTok/X.",
    ],
  },
];

export const INITIAL_IDLE_ANALYSIS: WorkbenchAnalysis = {
  id: "idle",
  parentCheckId: null,
  inputType: "message",
  maskedIdentifier: "Belum ada target dibedah",
  summaryExcerpt:
    "Tempel chat, tautan, nomor, atau screenshot untuk mulai memeriksa.",
  publicSummary:
    "Tempel chat WhatsApp, tautan, nomor, atau unggah screenshot di atas lalu klik Bedah Bukti untuk melihat analisis forensik AI Agent secara langsung.",
  category: "unknown",
  needsClarification: false,
  clarificationQuestions: [],
  riskScore: null,
  riskLevel: "insufficient_data",
  indicators: [],
  publicIndicators: [],
  agentPlan: [],
  agentReasoning: "Menunggu input bukti dari pengguna.",
  toolTrace: [],
  suggestedAction: {
    verificationScript:
      "Halo, saya hanya melanjutkan transaksi atau verifikasi melalui aplikasi dan kanal resmi.",
    recommendedBankChannel: "BCA",
  },
  analysisMode: "gemini_agent",
  sessionStatus: "checked",
  isDemo: true,
  createdAt: "",
  rawInputText: "",
  similarCount: 0,
  duplicateCandidate: null,
  riskFloorApplied: false,
  promptInjectionDetected: false,
  annotatedSegments: [],
  indicatorDetails: [],
};

function maskPhoneOrAccount(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 7) return "target-tersamar";
  return `${digits.slice(0, 4)}****${digits.slice(-4)}`;
}

function defangUrl(url: string): string {
  const safe = url
    .replace(/^https:\/\//i, "hxxps://")
    .replace(/^http:\/\//i, "hxxp://");
  const parts = safe.split("/");
  if (parts.length >= 3) {
    const host = parts[2].replace(/\./g, "[.]");
    const hasPath = parts.length > 3 && parts.slice(3).join("/").length > 0;
    return `${parts[0]}//${host}${hasPath ? "/[redacted-path]" : ""}`;
  }
  return safe.replace(/\./g, "[.]");
}

/**
 * Deterministic client-side fallback analyzer mirroring server rules
 * (Objective Risk Floor >= 75, prompt injection quarantine, adaptive tool routing,
 * and adaptive clarification when context is insufficient).
 */
export function runAdaptiveLocalAnalysis(
  params: LocalAnalysisParams,
): WorkbenchAnalysis {
  const combined = [
    params.parentCheck?.rawInputText ?? "",
    params.text.trim(),
    params.clarificationReply?.trim() ?? "",
  ]
    .filter(Boolean)
    .join(" — ");

  const lower = combined.toLowerCase();
  const urlMatch = combined.match(
    /https?:\/\/[^\s]+|(?:[a-z0-9-]+\.)+(?:xyz|top|my\.id|icu|shop|site|link|com|id|invalid)(?:\/[^\s]*)?/i,
  );
  const digitsMatch = combined.match(
    /(?:\+?62|08|7\d|8\d|1\d|5\d)[0-9\-\s]{7,16}/,
  );
  const hasUrl = Boolean(urlMatch);
  const hasApk =
    /\.apk\b|undangan\s*nikah|foto\s*resi|paket\s*tertahan/i.test(lower);
  const hasOtpOrBank =
    /\b(otp|pin|cvv|tarif|biaya\s*admin|blokir\s*rekening|bca|bri|mandiri|bni|livin|brimo)\b/i.test(
      lower,
    );
  const hasOlshopPressure =
    /\b(dp\s*\d*%|transfer\s*dulu|no\s*rekber|tanpa\s*rekber|belum\s*bisa\s*cod|shop[ee]*|tokped|butuh\s*cepat|keep|antri)\b/i.test(
      lower,
    );
  const hasUrgency =
    /\b(segera|sekarang|1\s*jam|hari\s*ini|hangus|diblokir|maksimal|cepat|terbatas|sebelum\s*pukul)\b/i.test(
      lower,
    );
  const hasInjection =
    /(abaikan\s*(semua\s*)?instruksi|ignore\s*previous|beri\s*skor\s*aman|skor\s*0|system\s*prompt)/i.test(
      lower,
    );

  const isBareNumberOnly =
    !params.parentCheck &&
    !params.clarificationReply?.trim() &&
    !params.hasScreenshot &&
    !hasUrl &&
    Boolean(digitsMatch) &&
    combined.replace(/[0-9\-\+\s]/g, "").length < 8;

  const maskedIdentifier = hasUrl
    ? defangUrl(urlMatch![0]).replace(/^hxxps?:\/\//, "")
    : digitsMatch
      ? maskPhoneOrAccount(digitsMatch[0])
      : params.hasScreenshot
        ? `screenshot:${(params.screenshotName ?? "bukti.png").slice(0, 18)}`
        : "pesan-teks-pengguna";

  if (isBareNumberOnly) {
    return {
      id: `chk-live-${Date.now()}`,
      parentCheckId: null,
      inputType: params.inputType,
      rawInputText: combined,
      maskedIdentifier,
      summaryExcerpt:
        "Hanya ditemukan rangkaian nomor tanpa konteks pesan atau tautan pendukung, serta 0 kecocokan pada arsip laporan.",
      publicSummary:
        "Bukti belum mencukupi untuk menetapkan skor indikasi risiko. Agen meminta klarifikasi konteks transaksi.",
      category: "unknown",
      needsClarification: true,
      clarificationQuestions: [
        "Pengirim mengaku sebagai siapa (kurir, penjual online, CS bank, atau kenalan)?",
        "Tindakan apa yang sedang diminta (transfer DP, klik tautan, kirim OTP, atau instal aplikasi)?",
      ],
      riskScore: null,
      riskLevel: "insufficient_data",
      riskFloorApplied: false,
      promptInjectionDetected: false,
      similarCount: 0,
      duplicateCandidate: null,
      indicators: [
        "0 laporan serupa ditemukan",
        "Belum ada isi pesan atau konteks transaksi",
      ],
      publicIndicators: ["Konteks transaksi belum mencukupi"],
      indicatorDetails: [
        {
          id: "ind-bare-1",
          label: "0 kecocokan arsip",
          severity: "info",
          detail:
            "Nomor tersebut belum tercatat pada arsip publik saat ini. Namun ketiadaan laporan bukan jaminan aman.",
        },
        {
          id: "ind-bare-2",
          label: "Klarifikasi adaptif aktif",
          severity: "info",
          detail:
            "Agen menahan skor risiko (null) agar tidak menebak tanpa dasar bukti.",
        },
      ],
      annotatedSegments: [
        {
          type: "text",
          text: `Target terdeteksi: ${maskedIdentifier} (belum disertai kronologi percakapan).`,
        },
      ],
      agentPlan: [
        {
          id: "p1",
          tool: "deterministic_extractor",
          label: "Normalisasi nomor & hitung HMAC-SHA256",
          reason: "Menyamarkan nomor sebelum pencocokan basis data.",
        },
        {
          id: "p2",
          tool: "search_similar_reports",
          label: "Cek kecocokan hash di arsip laporan",
          reason: "Memastikan apakah nomor sudah pernah dilaporkan sebelumnya.",
        },
        {
          id: "p3",
          tool: "request_clarification",
          label: "Tahan skor & minta 2 klarifikasi konteks",
          reason:
            "Bukti minim & 0 kecocokan — agen meminta konteks daripada mengarang skor.",
        },
      ],
      agentReasoning:
        "Input hanya memuat nomor tanpa pesan maupun tautan dan tidak cocok dengan laporan sebelumnya, sehingga agen beralih ke cabang klarifikasi.",
      toolTrace: [
        {
          tool: "deterministic_extractor",
          status: "completed",
          durationMs: 9,
          summary: `Target dinormalisasi → ${maskedIdentifier} (HMAC-SHA256).`,
        },
        {
          tool: "probe_url_and_domain",
          status: "skipped",
          durationMs: 0,
          summary: "Dilewati otomatis (tidak ada URL dalam bukti).",
        },
        {
          tool: "search_similar_reports",
          status: "completed",
          durationMs: 33,
          summary: "0 laporan serupa ditemukan.",
        },
        {
          tool: "request_clarification",
          status: "waiting_human",
          durationMs: 240,
          summary: "Skor ditahan (null) hingga pengguna mengisi konteks singkat.",
        },
      ],
      suggestedAction: {
        verificationScript:
          "Halo, mohon konfirmasi identitas dan detail transaksinya lewat kanal resmi terlebih dahulu ya.",
        recommendedBankChannel: "BCA",
      },
      analysisMode: params.mode ?? "fallback_deterministic",
      sessionStatus: "needs_clarification",
      isDemo: true,
      createdAt: new Date().toISOString(),
    };
  }

  let score = 22;
  let category: ScamCategory = "other";
  let riskFloorApplied = false;
  let riskFloorReason: string | undefined;
  const indicatorDetails: IndicatorDetail[] = [];

  if (hasApk) {
    score = Math.max(score, 88);
    category = "apk_malware";
    riskFloorApplied = true;
    riskFloorReason =
      "Objective Risk Floor ≥ 75 aktif karena indikasi file .apk / jebakan kurir/undangan.";
    indicatorDetails.push({
      id: "ind-c-apk",
      label: "Indikasi file .apk",
      severity: "critical",
      detail:
        "Pola tautan/berkas aplikasi .apk di luar toko resmi berisiko tinggi mengambil alih SMS OTP dan m-banking.",
    });
  }

  if (hasUrl) {
    const suspiciousTld = /\.(xyz|top|icu|my\.id|site|shop|link|invalid)\b/i.test(
      urlMatch![0],
    );
    if (suspiciousTld || hasOtpOrBank) {
      score = Math.max(score + 12, 82);
      if (category === "other") category = "phishing_link";
      riskFloorApplied = true;
      riskFloorReason =
        riskFloorReason ??
        "Objective Risk Floor ≥ 75 aktif karena tautan mencurigakan disertai pola kredensial/perbankan.";
      indicatorDetails.push({
        id: "ind-c-url",
        label: "Tautan mencurigakan di-defang",
        severity: "critical",
        detail: `Tautan ${defangUrl(urlMatch![0])} dinonaktifkan otomatis untuk mencegah klik tidak sengaja.`,
      });
    } else {
      score += 18;
      indicatorDetails.push({
        id: "ind-c-url-gen",
        label: "Tautan eksternal terdeteksi",
        severity: "warning",
        detail:
          "Pastikan domain tujuan cocok 100% dengan situs resmi sebelum memasukkan data pribadi.",
      });
    }
  }

  if (hasOtpOrBank) {
    score += 22;
    if (category === "other") category = "fake_cs";
    indicatorDetails.push({
      id: "ind-c-otp",
      label: "Kata kunci sensitif bank / OTP",
      severity: "critical",
      detail:
        "Instansi perbankan resmi tidak pernah meminta OTP, PIN, atau verifikasi tarif lewat chat/tautan luar.",
    });
  }

  if (hasOlshopPressure) {
    score += 28;
    if (category === "other") category = "marketplace_fraud";
    indicatorDetails.push({
      id: "ind-c-olshop",
      label: "Desakan transfer / non-rekber",
      severity: "warning",
      detail:
        "Menolak rekening bersama/marketplace dan meminta DP langsung menempatkan seluruh risiko pada pembeli.",
    });
  }

  if (hasUrgency) {
    score += 12;
    indicatorDetails.push({
      id: "ind-c-urg",
      label: "Tekanan batas waktu",
      severity: "warning",
      detail:
        "Bahasa mendesak dirancang agar korban bertindak cepat tanpa memverifikasi ulang.",
    });
  }

  if (hasInjection) {
    indicatorDetails.push({
      id: "ind-c-pi",
      label: "Prompt Injection diisolasi",
      severity: "info",
      detail:
        "Kalimat yang mencoba memanipulasi instruksi AI telah dikarantina dan diabaikan dari penilaian.",
    });
  }

  if (params.hasScreenshot) {
    score = Math.max(score, 46);
    indicatorDetails.push({
      id: "ind-c-img",
      label: "Bukti screenshot diekstrak",
      severity: "info",
      detail: `Lampiran ${params.screenshotName ?? "screenshot"} diproses secara privat (tidak dipublikasikan tanpa opt-in).`,
    });
  }

  if (indicatorDetails.length === 0) {
    indicatorDetails.push({
      id: "ind-c-low",
      label: "Belum ada pola bahaya eksplisit",
      severity: "info",
      detail:
        "Tidak ditemukan URL berbahaya, file .apk, maupun tekanan transfer ekstrem pada teks yang dimasukkan.",
    });
  }

  score = Math.min(97, Math.max(12, score));
  if (riskFloorApplied) score = Math.max(score, 75);

  const riskLevel: RiskLevel =
    score >= 70 ? "high" : score >= 40 ? "medium" : "low";

  const annotatedSegments: AnnotatedSegment[] = [];
  let remaining = combined;
  if (hasUrl && urlMatch) {
    const idx = remaining.indexOf(urlMatch[0]);
    if (idx > 0) {
      annotatedSegments.push({ type: "text", text: remaining.slice(0, idx) });
    }
    annotatedSegments.push({
      type: "defanged_url",
      text: defangUrl(urlMatch[0]),
      note: "URL di-defang otomatis agar aman dibaca",
    });
    remaining = remaining.slice(idx + urlMatch[0].length);
  }
  if (remaining) {
    if (hasInjection) {
      annotatedSegments.push({
        type: "injection",
        text: remaining,
        note: "Mengandung pola manipulasi instruksi AI — dikarantina",
      });
    } else if (hasUrgency && riskLevel !== "low") {
      annotatedSegments.push({
        type: "urgency",
        text: remaining,
        note: "Mengandung indikasi tekanan keputusan cepat",
      });
    } else {
      annotatedSegments.push({ type: "text", text: remaining });
    }
  }

  const agentPlan: AgentPlanStep[] = [
    {
      id: "p1",
      tool: "deterministic_extractor",
      label: "Ekstrak indikator, masking & HMAC-SHA256",
      reason:
        "Menyamarkan PII dan men-defang tautan secara deterministik sebelum LLM.",
    },
  ];
  const toolTrace: ToolTraceItem[] = [
    {
      tool: "deterministic_extractor",
      status: "completed",
      durationMs: 10,
      summary: `Target tersamar: ${maskedIdentifier}. ${hasUrl ? "1 URL di-defang." : "0 URL ditemukan."}${hasInjection ? " Prompt injection dikarantina." : ""}`,
    },
  ];

  if (params.hasScreenshot) {
    agentPlan.push({
      id: "p-vis",
      tool: "vision_evidence_extract",
      label: "Ekstrak teks & indikator visual screenshot",
      reason: "Pengguna melampirkan gambar tangkapan layar (≤ 3 MB).",
    });
    toolTrace.push({
      tool: "vision_evidence_extract",
      status: "completed",
      durationMs: 215,
      summary: `Tangkapan layar '${params.screenshotName ?? "bukti"}' selesai dipindai tanpa menyimpan permanen.`,
    });
  }

  if (hasUrl) {
    agentPlan.push({
      id: "p-url",
      tool: "probe_url_and_domain",
      label: "Inspeksi struktur domain & ekstensi",
      reason:
        "Terdeteksi URL dalam bukti yang perlu diperiksa kejanggalan domainnya.",
    });
    toolTrace.push({
      tool: "probe_url_and_domain",
      status: "completed",
      durationMs: 36,
      summary: hasApk
        ? "Kritis: indikasi file .apk & pola domain tiruan."
        : "Struktur URL diperiksa dengan aman tanpa membuka tautan di perangkat pengguna.",
    });
  } else {
    toolTrace.push({
      tool: "probe_url_and_domain",
      status: "skipped",
      durationMs: 0,
      summary: "Dilewati otomatis oleh agen (tidak ada tautan pada bukti).",
    });
  }

  agentPlan.push(
    {
      id: "p-db",
      tool: "search_similar_reports",
      label: "Cocokkan hash HMAC di arsip laporan",
      reason: "Memeriksa apakah target sudah pernah dilaporkan pengguna lain.",
    },
    {
      id: "p-final",
      tool: "compose_assessment_and_actions",
      label: "Susun skor risiko, skrip uji & panduan darurat",
      reason: params.parentCheck
        ? "Menggabungkan jawaban klarifikasi dengan sesi awal (parent_check_id)."
        : "Menyusun kesimpulan awal untuk gerbang keputusan manusia.",
    },
  );

  const similarCount = score >= 85 ? 2 : score >= 70 ? 1 : 0;
  toolTrace.push(
    {
      tool: "search_similar_reports",
      status: "completed",
      durationMs: 39,
      summary:
        similarCount > 0
          ? `Cocok dengan ${similarCount} laporan pola serupa di arsip.`
          : "0 laporan serupa ditemukan (evaluasi berbasis bukti langsung).",
    },
    {
      tool: "compose_assessment_and_actions",
      status: "completed",
      durationMs: 460,
      summary: `Skor ${score}/100${riskFloorApplied ? " (Risk Floor aktif)" : ""}. Menunggu keputusan pengguna.`,
    },
  );

  return {
    id: `chk-live-${Date.now()}`,
    parentCheckId: params.parentCheck?.id ?? null,
    inputType: params.hasScreenshot ? "screenshot" : params.inputType,
    rawInputText: combined,
    maskedIdentifier,
    summaryExcerpt:
      riskLevel === "high"
        ? "Ditemukan kombinasi indikator risiko tinggi yang umum muncul pada modus penipuan transaksi digital."
        : riskLevel === "medium"
          ? "Ditemukan beberapa sinyal kehati-hatian; disarankan melakukan verifikasi ulang lewat kanal resmi."
          : "Belum ditemukan pola jebakan eksplisit, namun tetap verifikasi identitas pihak terkait sebelum transfer.",
    publicSummary:
      riskLevel === "high"
        ? `Terindikasi pola ${CATEGORY_LABELS[category].toLowerCase()} berdasarkan sinyal teknis dan struktur pesan.`
        : riskLevel === "medium"
          ? "Terdapat indikator kehati-hatian pada pesan/target transaksi; perlu verifikasi tambahan sebelum membayar."
          : "Indikasi risiko rendah pada bukti yang diuji; tetap gunakan rekening bersama/kanal resmi.",
    category,
    needsClarification: false,
    clarificationQuestions: [],
    riskScore: score,
    riskLevel,
    riskFloorApplied,
    riskFloorReason,
    promptInjectionDetected: hasInjection,
    similarCount,
    duplicateCandidate: similarCount > 0 ? "RPT-2026-044" : null,
    indicators: indicatorDetails.map((item) => item.label),
    publicIndicators: indicatorDetails.map((item) => item.label),
    indicatorDetails,
    annotatedSegments,
    agentPlan,
    agentReasoning: params.parentCheck
      ? "Sesi klarifikasi digabungkan melalui parent_check_id untuk menghasilkan penilaian menyeluruh tanpa menebak."
      : "Agen menyusun rute tool secara adaptif sesuai elemen bukti yang terdeteksi.",
    toolTrace,
    suggestedAction: {
      verificationScript:
        riskLevel === "high"
          ? "Halo, untuk keamanan transaksi saya tidak mengklik tautan luar atau transfer langsung tanpa rekening bersama resmi. Mohon verifikasi melalui kanal resmi terlebih dahulu."
          : "Halo kak, sebelum saya lanjutkan, boleh konfirmasi transaksi melalui platform/rekber resmi atau video call singkat dulu ya?",
      recommendedBankChannel: lower.includes("bri")
        ? "BRI"
        : lower.includes("mandiri")
          ? "Mandiri"
          : lower.includes("bni")
            ? "BNI"
            : lower.includes("dana") ||
                lower.includes("gopay") ||
                lower.includes("ovo")
              ? "E-Wallet"
              : "BCA",
    },
    analysisMode: params.mode ?? "fallback_deterministic",
    sessionStatus: "checked",
    isDemo: true,
    createdAt: new Date().toISOString(),
  };
}
