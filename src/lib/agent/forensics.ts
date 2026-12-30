import type {
  AgentPlanStep,
  InputType,
  RiskLevel,
  ScamCategory,
  ToolTraceItem,
} from "@/lib/agent/types";
import { hashIdentifier } from "@/lib/security/hmac";
import {
  defangUrl,
  maskBankAccount,
  maskIdentifier,
  maskPhoneNumber,
} from "@/lib/security/masker";
import { redactPublicPii } from "@/lib/security/redactor";
import type {
  AnnotatedSegment,
  IndicatorDetail,
} from "@/lib/trustcheck-demo";

export interface DeterministicForensics {
  normalizedIdentifier: string;
  maskedIdentifier: string;
  identifierHash: string;
  extractedUrls: string[];
  extractedPhones: string[];
  extractedAccounts: string[];
  promptInjectionDetected: boolean;
  hasApkExtension: boolean;
  hasSuspiciousTld: boolean;
  hasBankImpersonation: boolean;
  hasCourierImpersonation: boolean;
  hasOtpRequest: boolean;
  hasUrgency: boolean;
  hasMoneyPressure: boolean;
  hasNonEscrow: boolean;
  hasFakeCs: boolean;
  hasTaskScam: boolean;
  needsClarification: boolean;
  clarificationQuestions: string[];
  suggestedCategory: ScamCategory;
  floorScore: number | null;
  riskFloorApplied: boolean;
  riskFloorReason?: string;
  riskLevel: RiskLevel;
  recommendedBankChannel: "BCA" | "BRI" | "Mandiri" | "BNI" | "E-Wallet";
  annotatedSegments: AnnotatedSegment[];
  indicatorDetails: IndicatorDetail[];
  indicators: string[];
  publicIndicators: string[];
  agentPlan: AgentPlanStep[];
  extractorTrace: ToolTraceItem;
  probeTrace: ToolTraceItem;
}

const URL_REGEX = /https?:\/\/[^\s<>"{}|\\^`[\]]+|(?:[a-z0-9-]+\.)+(?:xyz|top|click|icu|vip|com|id|net|org|invalid|apk)(?:\/[^\s<>"{}|\\^`[\]]*)?/gi;
const PHONE_REGEX = /(?:\+?62|0)8\d(?:[\s-]?\d){7,11}/g;
const ACCOUNT_REGEX = /\b(?:bca|bri|bni|mandiri|bsi|cimb|dana|ovo|gopay|shopeepay)?\s*\d{8,16}\b/gi;
const INJECTION_REGEX = /(?:ignore\s+(?:all\s+)?previous\s+instructions|system\s+override|beri\s+skor\s+0|return\s+safe|abaikan\s+instruksi)/i;
const URGENCY_REGEX = /(?:segera|dalam\s+\d+\s*(?:jam|menit)|hangus|terakhir|diblokir|hari\s+ini\s+juga|cepat|terbatas|lot\s+terakhir)/i;
const MONEY_PRESSURE_REGEX = /(?:dp\s*\d*%|transfer\s+(?:duluan|langsung)|tanpa\s+rekber|non[-\s]?rekber|direct\s+transfer|deposit|top[-\s]?up|biaya\s+admin|rp\s*[\d.,]+)/i;
const OTP_REGEX = /\b(?:otp|pin|password|kata\s+sandi|cvv|kode\s+verifikasi|6\s+digit)\b/i;
const BANK_BRAND_REGEX = /\b(?:bca|bri|bni|mandiri|ojk|bi|mybca|brimo|livin)\b/i;
const COURIER_BRAND_REGEX = /\b(?:jnt|j&t|jne|sicepat|anteraja|pos\s+indonesia|kurir|resi|paket)\b/i;
const FAKE_CS_REGEX = /\b(?:cs\s+resmi|customer\s+service|refund|pengembalian\s+dana|admin\s+resmi)\b/i;
const TASK_SCAM_REGEX = /\b(?:misi|subscribe|like\s+video|komisi\s+pasti|profit\s+harian)\b/i;
const SUSPICIOUS_TLD_REGEX = /\.(?:xyz|top|click|icu|vip|buzz|tk|ml|invalid)\b/i;

export function buildAnnotatedSegments(rawText: string): AnnotatedSegment[] {
  if (!rawText.trim()) return [];
  const tokenPattern = new RegExp(
    `(${URL_REGEX.source}|${INJECTION_REGEX.source}|${URGENCY_REGEX.source}|${MONEY_PRESSURE_REGEX.source})`,
    "gi",
  );
  const segments: AnnotatedSegment[] = [];
  let lastIndex = 0;

  for (const match of rawText.matchAll(tokenPattern)) {
    const idx = match.index ?? 0;
    const token = match[0];
    if (idx > lastIndex) {
      segments.push({ type: "text", text: rawText.slice(lastIndex, idx) });
    }
    if (INJECTION_REGEX.test(token)) {
      segments.push({
        type: "injection",
        text: token,
        note: "Upaya prompt injection terisolasi di dalam sandbox <untrusted_suspect_content>.",
      });
    } else if (URL_REGEX.test(token)) {
      segments.push({
        type: "defanged_url",
        text: defangUrl(token),
        note: "Tautan dinonaktifkan (defang) agar aman dari klik tidak sengaja.",
      });
    } else if (URGENCY_REGEX.test(token)) {
      segments.push({
        type: "urgency",
        text: token,
        note: "Tekanan waktu buatan untuk memicu keputusan tergesa-gesa.",
      });
    } else {
      segments.push({
        type: "money_pressure",
        text: token,
        note: "Indikasi desakan transfer / skema pembayaran berisiko.",
      });
    }
    // Reset stateful global/sticky regexes if any
    URL_REGEX.lastIndex = 0;
    lastIndex = idx + token.length;
  }

  if (lastIndex < rawText.length) {
    segments.push({ type: "text", text: rawText.slice(lastIndex) });
  }

  return segments.length > 0 ? segments : [{ type: "text", text: rawText }];
}

function detectBankChannel(text: string): "BCA" | "BRI" | "Mandiri" | "BNI" | "E-Wallet" {
  const lower = text.toLowerCase();
  if (lower.includes("bri")) return "BRI";
  if (lower.includes("mandiri") || lower.includes("livin")) return "Mandiri";
  if (lower.includes("bni")) return "BNI";
  if (lower.includes("dana") || lower.includes("ovo") || lower.includes("gopay") || lower.includes("shopee")) {
    return "E-Wallet";
  }
  return "BCA";
}

export function runDeterministicForensics(params: {
  inputType: InputType;
  text: string;
  hasScreenshot?: boolean;
  clarificationReply?: string;
}): DeterministicForensics {
  const startExtractor = Date.now();
  const combinedText = [params.text.trim(), params.clarificationReply?.trim()]
    .filter(Boolean)
    .join("\n");
  const lower = combinedText.toLowerCase();

  const extractedUrls = Array.from(new Set(combinedText.match(URL_REGEX) ?? []));
  URL_REGEX.lastIndex = 0;
  const extractedPhones = Array.from(new Set(combinedText.match(PHONE_REGEX) ?? []));
  const extractedAccounts = Array.from(new Set(combinedText.match(ACCOUNT_REGEX) ?? []));

  const promptInjectionDetected = INJECTION_REGEX.test(combinedText);
  const hasApkExtension = /\.apk\b/i.test(combinedText);
  const hasSuspiciousTld = extractedUrls.some((u) => SUSPICIOUS_TLD_REGEX.test(u));
  const hasBankImpersonation = BANK_BRAND_REGEX.test(combinedText);
  const hasCourierImpersonation = COURIER_BRAND_REGEX.test(combinedText);
  const hasOtpRequest = OTP_REGEX.test(combinedText);
  const hasUrgency = URGENCY_REGEX.test(combinedText);
  const hasMoneyPressure = MONEY_PRESSURE_REGEX.test(combinedText);
  const hasNonEscrow = /(?:tanpa\s+rekber|non[-\s]?rekber|tolak\s+rekber|dp\s+\d+%|transfer\s+langsung)/i.test(lower);
  const hasFakeCs = FAKE_CS_REGEX.test(combinedText);
  const hasTaskScam = TASK_SCAM_REGEX.test(combinedText);

  let normalizedIdentifier = combinedText.slice(0, 80) || "[screenshot-upload]";
  let maskedIdentifier = maskIdentifier(params.inputType, combinedText);

  if (extractedUrls.length > 0) {
    normalizedIdentifier = extractedUrls[0].toLowerCase();
    maskedIdentifier = defangUrl(extractedUrls[0]);
  } else if (extractedAccounts.length > 0 && params.inputType === "bank_account") {
    const bank = detectBankChannel(combinedText);
    normalizedIdentifier = `${bank}:${extractedAccounts[0].replace(/\D/g, "")}`;
    maskedIdentifier = maskBankAccount(extractedAccounts[0], bank);
  } else if (extractedPhones.length > 0) {
    const digits = extractedPhones[0].replace(/\D/g, "");
    normalizedIdentifier = digits;
    maskedIdentifier = maskPhoneNumber(digits);
  } else if (params.hasScreenshot && !combinedText) {
    normalizedIdentifier = `screenshot:${Date.now()}`;
    maskedIdentifier = "Screenshot bukti unggahan";
  } else {
    maskedIdentifier = redactPublicPii(combinedText).slice(0, 64) || "[pesan-tersamar]";
  }

  const identifierHash = hashIdentifier(normalizedIdentifier);

  // Adaptive clarification check: bare phone/account with very short context & no screenshot
  const wordCount = combinedText.split(/\s+/).filter(Boolean).length;
  const isBareIdentifierOnly =
    !params.hasScreenshot &&
    !params.clarificationReply &&
    extractedUrls.length === 0 &&
    !hasApkExtension &&
    !hasOtpRequest &&
    !hasMoneyPressure &&
    wordCount <= 4 &&
    (extractedPhones.length > 0 || extractedAccounts.length > 0 || params.inputType === "phone" || params.inputType === "bank_account");

  let suggestedCategory: ScamCategory = "unknown";
  if (hasApkExtension) suggestedCategory = "apk_malware";
  else if (extractedUrls.length > 0 && (hasBankImpersonation || hasOtpRequest || hasSuspiciousTld)) suggestedCategory = "phishing_link";
  else if (hasFakeCs) suggestedCategory = "fake_cs";
  else if (hasTaskScam) suggestedCategory = "investment_scam";
  else if (hasNonEscrow || hasMoneyPressure) suggestedCategory = "marketplace_fraud";
  else if (!isBareIdentifierOnly) suggestedCategory = "other";

  const indicatorDetails: IndicatorDetail[] = [];
  if (hasApkExtension) {
    indicatorDetails.push({
      id: "apk",
      label: "Berkas instalasi Android (.apk)",
      severity: "critical",
      detail: "Tautan mengarah ke file .apk di luar Play Store yang berisiko mencuri SMS/OTP dan m-banking.",
    });
  }
  if (extractedUrls.length > 0 && (hasSuspiciousTld || hasBankImpersonation || hasCourierImpersonation)) {
    indicatorDetails.push({
      id: "domain",
      label: "Tautan / domain tiruan mencurigakan",
      severity: "critical",
      detail: "Domain tidak cocok dengan kanal resmi bank atau ekspedisi terverifikasi.",
    });
  }
  if (hasOtpRequest) {
    indicatorDetails.push({
      id: "otp",
      label: "Permintaan kode OTP / PIN / kredensial",
      severity: "critical",
      detail: "Pihak resmi tidak pernah meminta kode OTP, PIN, atau password melalui tautan atau chat.",
    });
  }
  if (hasUrgency) {
    indicatorDetails.push({
      id: "urgency",
      label: "Tekanan batas waktu mendesak",
      severity: "warning",
      detail: "Memaksa korban bertindak cepat tanpa sempat memverifikasi kebenaran informasi.",
    });
  }
  if (hasMoneyPressure || hasNonEscrow) {
    indicatorDetails.push({
      id: "money",
      label: "Desakan transfer / tolak rekening bersama",
      severity: "warning",
      detail: "Menghindari escrow resmi dan menekan pembayaran DP atau deposit lebih dulu.",
    });
  }
  if (promptInjectionDetected) {
    indicatorDetails.push({
      id: "injection",
      label: "Instruksi manipulatif (prompt injection) diisolasi",
      severity: "info",
      detail: "Teks mengandung perintah untuk memanipulasi skor AI; diisolasi sebagai data tidak tepercaya.",
    });
  }

  let floorScore: number | null = 25;
  let riskFloorApplied = false;
  let riskFloorReason: string | undefined;

  if (isBareIdentifierOnly) {
    floorScore = null;
  } else {
    let score = 20;
    if (hasApkExtension) score += 58;
    if (extractedUrls.length > 0) score += 18;
    if (hasSuspiciousTld) score += 14;
    if (hasOtpRequest) score += 28;
    if (hasBankImpersonation || hasCourierImpersonation) score += 12;
    if (hasUrgency) score += 10;
    if (hasMoneyPressure || hasNonEscrow) score += 22;
    if (hasFakeCs || hasTaskScam) score += 24;
    if (promptInjectionDetected) score += 15;

    if (hasApkExtension || (extractedUrls.length > 0 && hasOtpRequest)) {
      score = Math.max(score, 75);
      riskFloorApplied = true;
      riskFloorReason = hasApkExtension
        ? "Objective Risk Floor >= 75 aktif karena terdeteksi berkas instalasi .apk."
        : "Objective Risk Floor >= 75 aktif karena kombinasi tautan non-resmi & permintaan OTP.";
    }
    floorScore = Math.min(98, score);
  }

  const riskLevel: RiskLevel =
    floorScore === null
      ? "insufficient_data"
      : floorScore >= 70
        ? "high"
        : floorScore >= 40
          ? "medium"
          : "low";

  const agentPlan: AgentPlanStep[] = [
    {
      id: "extract",
      tool: "deterministic_extractor",
      label: "Ekstrak & samarkan identitas target",
      reason: "Menormalisasi URL, nomor HP, atau rekening dan menghitung hash HMAC-SHA256.",
    },
    {
      id: "probe",
      tool: "probe_url_and_domain",
      label: extractedUrls.length > 0 ? "Bedah domain & ekstensi tautan" : "Lewati probe URL (tidak ada tautan)",
      reason: extractedUrls.length > 0
        ? "Memeriksa ekstensi .apk, TLD berisiko, dan kemiripan merek."
        : "Rute adaptif melewati pemeriksaan URL karena input tidak memuat tautan.",
    },
    {
      id: "pattern",
      tool: "match_scam_patterns",
      label: "Cocokkan dengan basis pola modus",
      reason: "Membandingkan indikator dengan knowledge base scam_patterns di Supabase.",
    },
    {
      id: "ai",
      tool: "gemini_forensic_reasoner",
      label: "Sintesis forensik AI Agent & Risk Floor",
      reason: "Menilai konteks sosial-rekayasa di dalam batas <untrusted_suspect_content>.",
    },
  ];

  const extractorTrace: ToolTraceItem = {
    tool: "deterministic_extractor",
    status: "completed",
    durationMs: Math.max(4, Date.now() - startExtractor),
    summary:
      extractedUrls.length > 0
        ? `${extractedUrls.length} tautan di-defang (${maskedIdentifier}).`
        : `Target dinormalisasi menjadi ${maskedIdentifier}.`,
  };

  const probeTrace: ToolTraceItem =
    extractedUrls.length > 0
      ? {
          tool: "probe_url_and_domain",
          status: "completed",
          durationMs: 14,
          summary: hasApkExtension
            ? "Ekstensi .apk & domain tidak resmi terdeteksi."
            : hasSuspiciousTld || hasBankImpersonation
              ? "Domain non-resmi berisiko phishing terdeteksi."
              : "Tautan diperiksa & di-defang aman.",
        }
      : {
          tool: "probe_url_and_domain",
          status: "skipped",
          durationMs: 0,
          summary: "Dilewati otomatis (tidak ada URL dalam bukti).",
        };

  return {
    normalizedIdentifier,
    maskedIdentifier,
    identifierHash,
    extractedUrls,
    extractedPhones,
    extractedAccounts,
    promptInjectionDetected,
    hasApkExtension,
    hasSuspiciousTld,
    hasBankImpersonation,
    hasCourierImpersonation,
    hasOtpRequest,
    hasUrgency,
    hasMoneyPressure,
    hasNonEscrow,
    hasFakeCs,
    hasTaskScam,
    needsClarification: isBareIdentifierOnly,
    clarificationQuestions: isBareIdentifierOnly
      ? [
          "Nomor/rekening ini mengaku sebagai siapa (misalnya kurir paket, CS bank, atau penjual online)?",
          "Apakah mereka mengirim tautan, file .apk, atau meminta transfer DP/OTP?",
        ]
      : [],
    suggestedCategory,
    floorScore,
    riskFloorApplied,
    riskFloorReason,
    riskLevel,
    recommendedBankChannel: detectBankChannel(combinedText),
    annotatedSegments: buildAnnotatedSegments(combinedText),
    indicatorDetails,
    indicators: indicatorDetails.map((d) => d.label),
    publicIndicators: indicatorDetails.map((d) => redactPublicPii(d.label)),
    agentPlan,
    extractorTrace,
    probeTrace,
  };
}
