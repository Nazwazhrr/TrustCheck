import dns from "node:dns/promises";
import net from "node:net";
import { defangUrl } from "@/lib/security/masker";

export interface UrlProbeResult {
  rawDefanged: string;
  finalDefanged: string;
  hostname: string;
  finalHostname: string;
  redirectHops: number;
  redirectChainDefanged: string[];
  httpStatus: number | null;
  reachable: boolean;
  isHttps: boolean;
  isOfficialAllowlisted: boolean;
  matchedOfficialBrand: string | null;
  isShortlink: boolean;
  isImpersonation: boolean;
  hasApkPayload: boolean;
  hasSuspiciousTld: boolean;
  signals: string[];
  probeError?: string;
}

export interface ProbeUrlLiveOutput {
  probedCount: number;
  results: UrlProbeResult[];
  highestRiskSignal: string | null;
  summary: string;
}

export interface ChannelMismatchOutput {
  mismatchDetected: boolean;
  claimedEntities: string[];
  unofficialChannels: string[];
  manipulationTactics: string[];
  contradictionDetails: string[];
  severityHint: "critical" | "high" | "medium" | "low";
  summary: string;
}

const OFFICIAL_ALLOWLIST: Array<{ brand: string; domains: string[] }> = [
  { brand: "BCA", domains: ["bca.co.id", "klikbca.com"] },
  { brand: "BRI", domains: ["bri.co.id"] },
  { brand: "Mandiri", domains: ["bankmandiri.co.id", "mandiri.co.id"] },
  { brand: "BNI", domains: ["bni.co.id"] },
  { brand: "J&T Express", domains: ["jet.co.id", "jtexpress.co.id"] },
  { brand: "JNE", domains: ["jne.co.id"] },
  { brand: "SiCepat", domains: ["sicepat.com"] },
  { brand: "Tokopedia", domains: ["tokopedia.com"] },
  { brand: "Shopee", domains: ["shopee.co.id"] },
  { brand: "OJK", domains: ["ojk.go.id"] },
  { brand: "DANA", domains: ["dana.id"] },
  { brand: "OVO", domains: ["ovo.id"] },
  { brand: "GoPay", domains: ["gopay.co.id"] },
];

const SHORTLINK_HOSTS = new Set([
  "bit.ly",
  "s.id",
  "tinyurl.com",
  "t.co",
  "cutt.ly",
  "rb.gy",
  "shorturl.at",
  "linktr.ee",
  "rebrand.ly",
  "is.gd",
]);

const BRAND_KEYWORDS: Array<{ brand: string; pattern: RegExp }> = [
  { brand: "BCA", pattern: /bca|mybca|klikbca/i },
  { brand: "BRI", pattern: /bri|brimo/i },
  { brand: "Mandiri", pattern: /mandiri|livin/i },
  { brand: "BNI", pattern: /bni|wondr/i },
  { brand: "J&T Express", pattern: /jnt|j-t|jet-?express/i },
  { brand: "JNE", pattern: /jne/i },
  { brand: "SiCepat", pattern: /sicepat/i },
  { brand: "Shopee", pattern: /shopee/i },
  { brand: "Tokopedia", pattern: /tokopedia/i },
  { brand: "OJK", pattern: /ojk/i },
  { brand: "DANA", pattern: /dana/i },
];

const SUSPICIOUS_TLD_REGEX = /\.(?:xyz|top|click|icu|vip|buzz|tk|ml|ga|cf|gq|invalid)$/i;
const APK_REGEX = /\.(?:apk|exe|msi|bat|scr)(?:[?#].*)?$/i;

function isPrivateOrBlockedIp(ip: string): boolean {
  if (!net.isIP(ip)) return false;
  if (ip === "::1" || ip === "::" || ip.startsWith("fe80:") || ip.startsWith("fc") || ip.startsWith("fd")) {
    return true;
  }
  const normalized = ip.startsWith("::ffff:") ? ip.slice(7) : ip;
  const parts = normalized.split(".").map((n) => Number.parseInt(n, 10));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return false;
  const [a, b] = parts;
  if (a === 10 || a === 127 || a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return false;
}

async function isSafePublicHost(hostname: string): Promise<boolean> {
  const lower = hostname.toLowerCase();
  if (
    lower === "localhost" ||
    lower.endsWith(".localhost") ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal") ||
    lower.endsWith(".invalid")
  ) {
    return false;
  }
  if (isPrivateOrBlockedIp(lower)) {
    return false;
  }
  try {
    const resolved = await dns.lookup(lower, { all: true });
    if (resolved.length === 0) return false;
    return resolved.every((entry) => !isPrivateOrBlockedIp(entry.address));
  } catch {
    return false;
  }
}

function matchOfficialDomain(hostname: string): string | null {
  const lower = hostname.toLowerCase();
  for (const entry of OFFICIAL_ALLOWLIST) {
    if (entry.domains.some((d) => lower === d || lower.endsWith(`.${d}`))) {
      return entry.brand;
    }
  }
  if (lower.endsWith(".go.id")) {
    return "Instansi Pemerintah (.go.id)";
  }
  return null;
}

function detectImpersonatedBrand(hostname: string): string | null {
  if (matchOfficialDomain(hostname)) return null;
  const lower = hostname.toLowerCase();
  for (const item of BRAND_KEYWORDS) {
    if (item.pattern.test(lower)) {
      return item.brand;
    }
  }
  return null;
}

function normalizeCandidateUrl(raw: string): URL | null {
  const trimmed = raw.trim().replace(/\[\.\]/g, ".").replace(/^hxxps?:\/\//i, (m) =>
    m.toLowerCase().startsWith("hxxps") ? "https://" : "http://",
  );
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProto);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function probeUrlLive(urls: string[]): Promise<ProbeUrlLiveOutput> {
  const uniqueUrls = Array.from(new Set(urls.map((u) => u.trim()).filter(Boolean))).slice(0, 3);
  if (uniqueUrls.length === 0) {
    return {
      probedCount: 0,
      results: [],
      highestRiskSignal: null,
      summary: "Tidak ada URL yang perlu diinspeksi secara live.",
    };
  }

  const results: UrlProbeResult[] = [];

  for (const rawUrl of uniqueUrls) {
    const parsed = normalizeCandidateUrl(rawUrl);
    if (!parsed) {
      results.push({
        rawDefanged: defangUrl(rawUrl),
        finalDefanged: defangUrl(rawUrl),
        hostname: "unknown",
        finalHostname: "unknown",
        redirectHops: 0,
        redirectChainDefanged: [],
        httpStatus: null,
        reachable: false,
        isHttps: false,
        isOfficialAllowlisted: false,
        matchedOfficialBrand: null,
        isShortlink: false,
        isImpersonation: false,
        hasApkPayload: APK_REGEX.test(rawUrl),
        hasSuspiciousTld: SUSPICIOUS_TLD_REGEX.test(rawUrl),
        signals: ["Format URL tidak valid atau mencurigakan"],
        probeError: "Invalid URL",
      });
      continue;
    }

    let currentUrl = parsed;
    const redirectChainDefanged: string[] = [defangUrl(currentUrl.toString())];
    let redirectHops = 0;
    let httpStatus: number | null = null;
    let reachable = false;
    let probeError: string | undefined;

    for (let hop = 0; hop < 3; hop++) {
      const safe = await isSafePublicHost(currentUrl.hostname);
      if (!safe) {
        probeError = currentUrl.hostname.endsWith(".invalid")
          ? "Domain simulasi (.invalid) diisolasi"
          : "Host diblokir oleh proteksi anti-SSRF atau tidak dapat di-resolve";
        break;
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2500);
      try {
        const res = await fetch(currentUrl.toString(), {
          method: "HEAD",
          redirect: "manual",
          signal: controller.signal,
          headers: {
            "User-Agent": "TrustCheck-ForensicProbe/1.0 (+https://trustcheck.local)",
          },
        });
        clearTimeout(timeoutId);
        httpStatus = res.status;
        reachable = true;

        const location = res.headers.get("location");
        if (res.status >= 300 && res.status < 400 && location) {
          const nextUrl = new URL(location, currentUrl);
          if (nextUrl.protocol !== "http:" && nextUrl.protocol !== "https:") {
            probeError = "Redirect mengarah ke protokol non-HTTP";
            break;
          }
          redirectHops += 1;
          currentUrl = nextUrl;
          redirectChainDefanged.push(defangUrl(currentUrl.toString()));
        } else {
          break;
        }
      } catch (err) {
        clearTimeout(timeoutId);
        probeError = err instanceof Error ? err.message : "Timeout/gagal menjangkau host";
        break;
      }
    }

    const finalHost = currentUrl.hostname.toLowerCase();
    const matchedOfficialBrand = matchOfficialDomain(finalHost);
    const isOfficialAllowlisted = Boolean(matchedOfficialBrand);
    const impersonatedBrand = detectImpersonatedBrand(finalHost);
    const isImpersonation = Boolean(impersonatedBrand);
    const isShortlink = SHORTLINK_HOSTS.has(parsed.hostname.toLowerCase());
    const hasApkPayload = APK_REGEX.test(currentUrl.pathname) || APK_REGEX.test(rawUrl);
    const hasSuspiciousTld = SUSPICIOUS_TLD_REGEX.test(finalHost);
    const isHttps = currentUrl.protocol === "https:";

    const signals: string[] = [];
    if (hasApkPayload) {
      signals.push("Tautan mengarah ke berkas instalasi berbahaya (.apk/.exe)");
    }
    if (isImpersonation && impersonatedBrand) {
      signals.push(`Domain tiruan mengatasnamakan ${impersonatedBrand} di luar domain resmi`);
    }
    if (hasSuspiciousTld) {
      signals.push(`Menggunakan TLD berisiko tinggi pada ${finalHost}`);
    }
    if (isShortlink) {
      signals.push(
        redirectHops > 0
          ? `Shortlink (${parsed.hostname}) melakukan ${redirectHops} redirect menuju ${finalHost}`
          : `Menggunakan pemendek tautan (${parsed.hostname}) yang menyamarkan tujuan asli`,
      );
    }
    if (!isHttps) {
      signals.push("Tidak menggunakan enkripsi HTTPS");
    }
    if (isOfficialAllowlisted && matchedOfficialBrand) {
      signals.push(`Cocok dengan allowlist domain resmi ${matchedOfficialBrand}`);
    }

    results.push({
      rawDefanged: defangUrl(rawUrl),
      finalDefanged: defangUrl(currentUrl.toString()),
      hostname: parsed.hostname.toLowerCase(),
      finalHostname: finalHost,
      redirectHops,
      redirectChainDefanged,
      httpStatus,
      reachable,
      isHttps,
      isOfficialAllowlisted,
      matchedOfficialBrand,
      isShortlink,
      isImpersonation,
      hasApkPayload,
      hasSuspiciousTld,
      signals,
      probeError,
    });
  }

  const allSignals = results.flatMap((r) => r.signals);
  const highestRiskSignal =
    allSignals.find((s) => s.includes(".apk")) ??
    allSignals.find((s) => s.includes("tiruan")) ??
    allSignals[0] ??
    null;

  const summary = highestRiskSignal
    ? `Probe ${results.length} URL selesai: ${highestRiskSignal}.`
    : `Probe ${results.length} URL selesai tanpa temuan redirect berbahaya.`;

  return {
    probedCount: results.length,
    results,
    highestRiskSignal,
    summary,
  };
}

export function analyzeChannelMismatch(text: string): ChannelMismatchOutput {
  const claimedEntities: string[] = [];
  const unofficialChannels: string[] = [];
  const manipulationTactics: string[] = [];
  const contradictionDetails: string[] = [];

  if (/\b(?:bca|bri|bni|mandiri|bsi|mybca|brimo|livin)\b/i.test(text)) {
    claimedEntities.push("Perbankan Resmi");
  }
  if (/\b(?:jnt|j&t|jne|sicepat|anteraja|pos\s+indonesia|kurir)\b/i.test(text)) {
    claimedEntities.push("Ekspedisi / Kurir");
  }
  if (/\b(?:shopee|tokopedia|lazada|blibli|tiktok\s*shop)\b/i.test(text)) {
    claimedEntities.push("Marketplace Resmi");
  }
  if (/\b(?:ojk|bank\s+indonesia|kominfo|pajak|bea\s+cukai|polri)\b/i.test(text)) {
    claimedEntities.push("Instansi / Regulator");
  }
  if (/\b(?:cs\s+resmi|customer\s+service|admin\s+resmi|petugas\s+resmi)\b/i.test(text)) {
    claimedEntities.push("Layanan CS / Admin Resmi");
  }

  const hasPersonalPhone = /(?:\+?62|0)8\d(?:[\s-]?\d){7,11}/.test(text) || /wa\.me\//i.test(text);
  if (hasPersonalPhone) {
    unofficialChannels.push("Nomor seluler / WhatsApp pribadi (08xx)");
  }
  if (/\b(?:rekening\s+pribadi|atas\s+nama\s+[a-z]+|dana|ovo|gopay|shopeepay)\b/i.test(text)) {
    unofficialChannels.push("Transfer ke rekening pribadi atau e-wallet non-korporat");
  }
  if (/\b(?:tanpa\s+rekber|non[-\s]?rekber|tolak\s+rekber|direct\s+transfer|transfer\s+langsung)\b/i.test(text)) {
    unofficialChannels.push("Penolakan rekening bersama (non-escrow)");
  }

  if (/(?:segera|dalam\s+\d+\s*(?:jam|menit)|hangus|diblokir|terakhir|lot\s+terakhir)/i.test(text)) {
    manipulationTactics.push("Tekanan urgensi buatan (ancaman hangus/blokir)");
  }
  if (/\b(?:otp|pin|password|kata\s+sandi|cvv|kode\s+verifikasi|6\s+digit)\b/i.test(text)) {
    manipulationTactics.push("Permintaan kredensial rahasia (OTP/PIN/CVV)");
  }
  if (/(?:dp\s*\d*%|transfer\s+duluan|biaya\s+admin|deposit|top[-\s]?up)/i.test(text)) {
    manipulationTactics.push("Desakan transfer awal / deposit sebelum bukti nyata");
  }
  if (/\b(?:amanah|dijamin\s+aman|no\s+tipu|berkah|komisi\s+pasti|profit\s+harian)\b/i.test(text)) {
    manipulationTactics.push("Bujukan kepercayaan verbal / janji keuntungan pasti");
  }

  if (claimedEntities.length > 0 && hasPersonalPhone) {
    contradictionDetails.push(
      `Mengatasnamakan ${claimedEntities.join(" / ")} namun menghubungi lewat nomor pribadi 08xx/WhatsApp.`,
    );
  }
  if (
    claimedEntities.some((c) => c.includes("Marketplace") || c.includes("Perbankan")) &&
    unofficialChannels.some((u) => u.includes("non-escrow") || u.includes("rekening pribadi"))
  ) {
    contradictionDetails.push(
      "Mengklaim transaksi resmi namun memaksa keluar dari sistem escrow/pembayaran resmi.",
    );
  }
  if (claimedEntities.length > 0 && manipulationTactics.some((t) => t.includes("OTP"))) {
    contradictionDetails.push(
      "Mengaku pihak resmi sambil meminta OTP/PIN/tautan verifikasi di luar aplikasi resmi.",
    );
  }

  const mismatchDetected = contradictionDetails.length > 0 || (claimedEntities.length > 0 && unofficialChannels.length > 0);

  let severityHint: ChannelMismatchOutput["severityHint"] = "low";
  if (contradictionDetails.length >= 2 || manipulationTactics.some((t) => t.includes("OTP"))) {
    severityHint = "critical";
  } else if (mismatchDetected || manipulationTactics.length >= 2) {
    severityHint = "high";
  } else if (unofficialChannels.length > 0 || manipulationTactics.length > 0) {
    severityHint = "medium";
  }

  const summary = mismatchDetected
    ? `Kontradiksi saluran terdeteksi (${severityHint}): ${contradictionDetails[0] ?? unofficialChannels[0]}`
    : manipulationTactics.length > 0
      ? `Terdeteksi ${manipulationTactics.length} taktik social engineering (${manipulationTactics[0]}).`
      : "Tidak ditemukan kontradiksi saluran resmi vs pribadi yang mencolok.";

  return {
    mismatchDetected,
    claimedEntities,
    unofficialChannels,
    manipulationTactics,
    contradictionDetails,
    severityHint,
    summary,
  };
}
