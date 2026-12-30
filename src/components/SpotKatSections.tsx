"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ClipboardCheck,
  Copy,
  Eye,
  EyeOff,
  ImagePlus,
  Loader2,
  Lock,
  PhoneCall,
  Send,
  ShieldAlert,
  Trash2,
  UserCheck,
  Webhook,
} from "lucide-react";
import type { InputType, ToolTraceItem } from "@/lib/agent/types";
import {
  BANK_EMERGENCY_GUIDES,
  CATEGORY_LABELS,
  DEMO_PRESETS,
  buildOfficialReportDraft,
  type BankEmergencyGuide,
  type DemoPreset,
  type DemoRole,
  type WorkbenchAnalysis,
} from "@/lib/trustcheck-demo";
import { TrustCheckLogoMark } from "@/components/TrustCheckNavbar";

interface SpotKatSectionsProps {
  inputType: InputType;
  onInputTypeChange: (mode: InputType) => void;
  inputText: string;
  onInputTextChange: (val: string) => void;
  screenshotFile: File | null;
  screenshotUrl: string | null;
  screenshotError: string | null;
  onUploadScreenshot: (file: File) => void;
  onRemoveScreenshot: () => void;
  emergencyChecked: boolean;
  onEmergencyCheckedChange: (checked: boolean) => void;
  onRunCheck: () => void;
  onSelectPreset: (preset: DemoPreset) => void;
  onSubmitClarification: (reply: string) => void;
  activePresetId: string | null;
  analysis: WorkbenchAnalysis;
  isStreaming: boolean;
  visibleTraceCount: number;
  demoRole: DemoRole;
  onQuickDemoUser: () => void;
  onReportSubmitted: () => void;
}

const INPUT_TABS: { id: InputType; label: string; placeholder: string }[] = [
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

const POLAROID_VISUALS: Record<
  DemoPreset["id"],
  {
    tilt: string;
    image: string;
    alt: string;
    subtitle: string;
    place: string;
  }
> = {
  apk_kurir: {
    tilt: "lg:-rotate-2",
    image: "/polaroid-apk.jpg",
    alt: "Paket kurir di lantai keramik di samping ponsel",
    subtitle: "Skor 94/100 · File .APK",
    place: "Kurir Ekspedisi Palsu",
  },
  phishing_bank: {
    tilt: "lg:rotate-1",
    image: "/polaroid-phishing.jpg",
    alt: "Kartu debit dan ponsel di meja dekat jendela",
    subtitle: "Skor 89/100 · Phishing",
    place: "Domain Tiruan Bank",
  },
  jual_beli_murah: {
    tilt: "lg:-rotate-1",
    image: "/polaroid-olshop.jpg",
    alt: "Kotak ponsel dan paket belanja online",
    subtitle: "Skor 78/100 · Olshop",
    place: "Transaksi Non-Rekber",
  },
  clarify_phone: {
    tilt: "lg:rotate-2",
    image: "/polaroid-clarify.jpg",
    alt: "Tangan memegang ponsel di meja kafe",
    subtitle: "Klarifikasi Adaptif AI",
    place: "Cek Nomor Asing",
  },
};

export function SpotKatSections({
  inputType,
  onInputTypeChange,
  inputText,
  onInputTextChange,
  screenshotFile,
  screenshotUrl,
  screenshotError,
  onUploadScreenshot,
  onRemoveScreenshot,
  emergencyChecked,
  onEmergencyCheckedChange,
  onRunCheck,
  onSelectPreset,
  onSubmitClarification,
  activePresetId,
  analysis,
  isStreaming,
  visibleTraceCount,
  demoRole,
  onQuickDemoUser,
  onReportSubmitted,
}: SpotKatSectionsProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [revealEnvelope, setRevealEnvelope] = useState(false);
  const [selectedIndicatorId, setSelectedIndicatorId] = useState<string | null>(
    analysis.indicatorDetails[0]?.id ?? null,
  );
  const [activeSegmentNote, setActiveSegmentNote] = useState<string | null>(null);
  const [clarificationReply, setClarificationReply] = useState("");
  const [rescueTab, setRescueTab] = useState<"script" | "emergency">("script");
  const [selectedBank, setSelectedBank] = useState<BankEmergencyGuide["id"]>("BCA");
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const [emergencyRecordedAt, setEmergencyRecordedAt] = useState<string | null>(null);

  const [copiedScript, setCopiedScript] = useState(false);
  const [copiedDraft, setCopiedDraft] = useState(false);

  const [privateNote, setPrivateNote] = useState("");
  const [optInScreenshot, setOptInScreenshot] = useState(false);
  const [needLoginPrompt, setNeedLoginPrompt] = useState(false);
  const [reportState, setReportState] = useState<{
    status: "idle" | "reported" | "marked_safe";
    reportCode?: string;
    draft?: string;
    webhookTime?: string;
  }>({ status: "idle" });

  useEffect(() => {
    setSelectedIndicatorId(analysis.indicatorDetails[0]?.id ?? null);
    setActiveSegmentNote(null);
    setClarificationReply("");
    setReportState({ status: "idle" });
    setNeedLoginPrompt(false);
    setEmergencyRecordedAt(null);
    setCheckedSteps({});
    const recBank = analysis.suggestedAction.recommendedBankChannel as
      | BankEmergencyGuide["id"]
      | undefined;
    if (recBank && BANK_EMERGENCY_GUIDES.some((b) => b.id === recBank)) {
      setSelectedBank(recBank);
    }
  }, [analysis.id, analysis.indicatorDetails, analysis.suggestedAction.recommendedBankChannel]);

  useEffect(() => {
    if (emergencyChecked) {
      setRescueTab("emergency");
    }
  }, [emergencyChecked]);

  useEffect(() => {
    if (demoRole !== "guest" && needLoginPrompt) {
      setNeedLoginPrompt(false);
    }
  }, [demoRole, needLoginPrompt]);

  const activeTabMeta =
    INPUT_TABS.find((t) => t.id === inputType) ?? INPUT_TABS[0];

  const activeIndicator =
    analysis.indicatorDetails.find((i) => i.id === selectedIndicatorId) ??
    analysis.indicatorDetails[0];

  const activeBankGuide =
    BANK_EMERGENCY_GUIDES.find((b) => b.id === selectedBank) ??
    BANK_EMERGENCY_GUIDES[0];

  const displayedTraces: ToolTraceItem[] = isStreaming
    ? analysis.toolTrace.slice(0, visibleTraceCount)
    : analysis.toolTrace;

  function copyToClipboard(text: string, which: "script" | "draft") {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    if (which === "script") {
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 1800);
    } else {
      setCopiedDraft(true);
      setTimeout(() => setCopiedDraft(false), 2000);
    }
  }

  function handleReportClick() {
    if (demoRole === "guest") {
      setNeedLoginPrompt(true);
      return;
    }
    const reportCode = `RPT-2026-${String(Math.floor(100 + Math.random() * 899))}`;
    const draft = buildOfficialReportDraft(analysis, privateNote, reportCode);
    const now = new Date().toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    setReportState({
      status: "reported",
      reportCode,
      draft,
      webhookTime: now,
    });
    onReportSubmitted();
  }

  function handleClarifySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!clarificationReply.trim()) return;
    onSubmitClarification(clarificationReply.trim());
  }

  function handleRecordEmergency() {
    const now = new Date().toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
    setEmergencyRecordedAt(now);
  }

  const spectrumPercent =
    analysis.riskScore !== null
      ? Math.max(4, Math.min(96, analysis.riskScore))
      : null;

  return (
    <>
      {/* =====================================================================
          BAND 2: DEEP SLATE BAND (#1e293b) — Polaroid Row
         ===================================================================== */}
      <section className="bg-[#1e293b] pb-20 pt-12 text-white sm:pb-28 sm:pt-14">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-10">
          <h2 className="font-heading text-[34px] font-extrabold leading-[1.08] tracking-[-0.03em] sm:text-[44px]">
            Terhindar sebelum klik.
          </h2>
          <p className="mt-2.5 max-w-[540px] text-[16px] text-white/80">
            Klik salah satu kartu kasus sintetis di bawah untuk membedah polanya
            secara langsung bersama AI Agent.
          </p>

          {/* 4 Tilted Polaroid Cards */}
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {DEMO_PRESETS.map((preset) => {
              const style = POLAROID_VISUALS[preset.id];
              const isSelected = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectPreset(preset)}
                  className={`focus-ink group cursor-pointer rounded-[22px] bg-white p-3.5 text-left text-[#1e293b] shadow-[0_18px_38px_-14px_rgba(0,0,0,0.45)] transition-all duration-300 hover:rotate-0 hover:-translate-y-1.5 ${style.tilt} ${
                    isSelected ? "ring-4 ring-[#64748b]" : ""
                  }`}
                >
                  <div className="relative aspect-[4/3] overflow-hidden rounded-[14px] bg-[#e8eef5]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={style.image}
                      alt={style.alt}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <span className="absolute left-2.5 top-2.5 rounded-full bg-white/95 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#1e293b] shadow-xs">
                      {preset.result.riskScore !== null ? `${preset.result.riskScore}/100` : "Klarifikasi"}
                    </span>
                  </div>
                  <div className="px-1.5 pb-1 pt-3.5">
                    <p className="font-heading text-[18px] font-extrabold tracking-[-0.02em] text-[#1e293b]">
                      {preset.chipLabel}
                    </p>
                    <p className="mt-0.5 text-[13px] font-semibold text-[#3b66d4]">
                      {style.subtitle}
                    </p>
                    <p className="mt-0.5 text-[12px] text-[#64748b]">
                      {style.place}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
          BAND 3: ICY MIST BAND — 3 Steps + 3 Fanned Glass Cards over Soft Mesh
         ===================================================================== */}
      <section
        id="cara-kerja"
        className="scroll-mt-[76px] bg-[#e8eef5] py-20 sm:py-28"
      >
        <div className="mx-auto grid max-w-[1280px] grid-cols-1 items-center gap-12 px-5 sm:px-10 lg:grid-cols-12">
          {/* Left: 3 Numbered Ink Steps */}
          <div className="lg:col-span-5">
            <h2 className="font-heading text-[34px] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#1e293b] sm:text-[42px]">
              Cara kerjanya
            </h2>

            <ol className="mt-8 space-y-7">
              <li className="flex items-start gap-4">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1e293b] font-heading text-[15px] font-extrabold text-white">
                  1
                </span>
                <div>
                  <h3 className="font-heading text-[18px] font-bold text-[#1e293b]">
                    Tempel chat, link, atau screenshot
                  </h3>
                  <p className="mt-1 text-[14.5px] leading-[1.6] text-[#64748b]">
                    Cukup salin pesan mencurigakan, nomor rekening, atau unggah
                    tangkapan layar (maks. 3 MB) tanpa perlu login.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-4">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1e293b] font-heading text-[15px] font-extrabold text-white">
                  2
                </span>
                <div>
                  <h3 className="font-heading text-[18px] font-bold text-[#1e293b]">
                    Agen membedah secara adaptif
                  </h3>
                  <p className="mt-1 text-[14.5px] leading-[1.6] text-[#64748b]">
                    Agen men-defang URL, mencocokkan HMAC-SHA256 di arsip publik,
                    dan memilih bertanya balik jika bukti belum cukup.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-4">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1e293b] font-heading text-[15px] font-extrabold text-white">
                  3
                </span>
                <div>
                  <h3 className="font-heading text-[18px] font-bold text-[#1e293b]">
                    Kamu yang pegang kendali akhir
                  </h3>
                  <p className="mt-1 text-[14.5px] leading-[1.6] text-[#64748b]">
                    Salin skrip balasan sopan, ikuti panduan darurat 5 menit per
                    bank, atau laporkan ke moderator beserta draf OJK.
                  </p>
                </div>
              </li>
            </ol>
          </div>

          {/* Right: 3 Fanned Floating Cards (Clean 1px hairline + layered studio shadow, NO thick 5px black bezel) */}
          <div className="relative flex items-center justify-center py-6 lg:col-span-7">
            <div className="grid w-full max-w-[680px] grid-cols-1 gap-5 sm:grid-cols-3 sm:items-center sm:gap-3.5">
              {/* Card 1: Anatomi */}
              <div className="rounded-[24px] border border-[#1e293b]/10 bg-white p-3.5 shadow-[0_22px_46px_-14px_rgba(30,41,59,0.16),0_4px_12px_-4px_rgba(30,41,59,0.06)] sm:-rotate-3 sm:translate-y-2">
                <div className="overflow-hidden rounded-[14px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/polaroid-apk.jpg"
                    alt="Pratinjau bukti kurir"
                    className="aspect-[16/10] w-full object-cover"
                  />
                </div>
                <div className="mt-2.5 flex items-center justify-between text-[10.5px] font-semibold text-[#64748b]">
                  <span>01 · Bukti</span>
                  <span className="rounded-full bg-[#e8eef5] px-2 py-0.5 text-[#1e293b]">
                    Di-defang
                  </span>
                </div>
                <p className="mt-1.5 font-heading text-[14.5px] font-bold text-[#1e293b]">
                  Anatomi Pesan
                </p>
                <div className="mt-2 rounded-[10px] bg-[#e8eef5] px-2.5 py-1.5 font-mono text-[10px] text-[#1e293b]">
                  hxxp://jnt-cek-paket[.]xyz
                </div>
              </div>

              {/* Card 2 (Center Elevated): Jejak Agen */}
              <div className="z-10 rounded-[26px] border border-[#1e293b]/12 bg-[#f8fafc] p-3.5 shadow-[0_28px_58px_-14px_rgba(30,41,59,0.22),0_6px_16px_-4px_rgba(30,41,59,0.08)] sm:scale-105">
                <div className="overflow-hidden rounded-[14px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/polaroid-phishing.jpg"
                    alt="Pratinjau pengecekan agen"
                    className="aspect-[16/10] w-full object-cover"
                  />
                </div>
                <div className="mt-2.5 flex items-center justify-between text-[10.5px] font-semibold text-[#3b66d4]">
                  <span>02 · AI Agent</span>
                  <span className="font-mono text-[10px] text-[#64748b]">SSE</span>
                </div>
                <p className="mt-1 font-heading text-[15px] font-extrabold text-[#1e293b]">
                  Rencana Adaptif
                </p>
                <ul className="mt-2 space-y-1.5 text-[10.5px]">
                  {analysis.toolTrace.slice(0, 3).map((t, i) => (
                    <li
                      key={i}
                      className="flex items-center justify-between rounded-[8px] bg-white px-2 py-1 shadow-[0_1px_2px_rgba(30,41,59,0.05)]"
                    >
                      <span className="truncate font-mono text-[10px] text-[#1e293b]">
                        {t.tool}
                      </span>
                      <span className="ml-1 shrink-0 font-mono text-[9.5px] text-[#3b66d4]">
                        {t.status === "skipped" ? "skip" : `${t.durationMs ?? 0}ms`}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Card 3: Darurat & Keputusan */}
              <div className="rounded-[24px] border border-[#1e293b]/10 bg-white p-3.5 shadow-[0_22px_46px_-14px_rgba(30,41,59,0.16),0_4px_12px_-4px_rgba(30,41,59,0.06)] sm:rotate-3 sm:translate-y-2">
                <div className="overflow-hidden rounded-[14px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/polaroid-olshop.jpg"
                    alt="Pratinjau keputusan pengguna"
                    className="aspect-[16/10] w-full object-cover"
                  />
                </div>
                <div className="mt-2.5 flex items-center justify-between text-[10.5px] font-semibold text-[#64748b]">
                  <span>03 · Aksi</span>
                  <span className="rounded-full bg-[#e8eef5] px-2 py-0.5 text-[#3b66d4]">
                    HITL
                  </span>
                </div>
                <p className="mt-1.5 font-heading text-[14.5px] font-bold text-[#1e293b]">
                  Keputusanmu
                </p>
                <div className="mt-2 rounded-full bg-[#1e293b] py-1.5 text-center text-[10.5px] font-semibold text-white">
                  Skrip · Darurat 5M · Lapor
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          BAND 4: LIGHT GLASS CANVAS — Stat Split Card (Balanced Left/Right!)
         ===================================================================== */}
      <section
        id="hasil-bedah"
        className="scroll-mt-[76px] bg-[#f8fafc] py-20 sm:py-28"
      >
        <div className="mx-auto grid max-w-[1280px] grid-cols-1 items-center gap-12 px-5 sm:px-10 lg:grid-cols-12">
          {/* Left: Rounded Photo + Crisp Frosted Liquid-Glass Stat Pill */}
          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-[28px] shadow-[0_24px_54px_-22px_rgba(30,41,59,0.22)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/polaroid-clarify.jpg"
                alt="Pengguna memeriksa bukti transaksi di ponsel"
                className="aspect-[4/3] w-full object-cover lg:aspect-[5/4]"
              />

              {/* Crisp Frosted Liquid-Glass Stat Pill (High Legibility over Photo!) */}
              <div className="inset-x-5 bottom-5 flex items-center gap-4 rounded-[20px] bg-white px-5 py-4 shadow-lg sm:absolute sm:max-w-[360px]">
                <div className="flex shrink-0 items-baseline gap-1">
                  <span className="font-heading text-[38px] font-extrabold leading-none tracking-[-0.04em] text-[#1e293b] tabular">
                    {analysis.riskScore !== null ? analysis.riskScore : "—"}
                  </span>
                  <span className="font-mono text-[12px] font-semibold text-[#475569]">
                    /100
                  </span>
                </div>
                <p className="text-[12.5px] font-medium leading-[1.45] text-[#1e293b]/85">
                  Indikasi risiko awal — bukan bukti atau vonis hukum.
                </p>
              </div>
            </div>
          </div>

          {/* Right: Bold Heading + Interactive Evidence Anatomy & Clarification */}
          <div className="lg:col-span-6">
            <h2 className="font-heading text-[32px] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#1e293b] sm:text-[42px]">
              {analysis.needsClarification
                ? "Butuh sedikit konteks sebelum memberi skor."
                : analysis.riskLevel === "high"
                  ? "Terdeteksi sinyal jebakan sebelum kamu transfer."
                  : "Hasil bedah awal siap kamu tinjau."}
            </h2>

            <p className="mt-4 text-[16px] leading-[1.65] text-[#64748b]">
              {analysis.publicSummary}
            </p>

            {/* Unified TrustCheck Metadata Row + Monochrome Ink Spectrum */}
            <div className="mt-4 flex flex-wrap items-center gap-2 text-[12px]">
              <span className="rounded-full bg-[#e8eef5] px-3 py-1 font-semibold text-[#1e293b]">
                {CATEGORY_LABELS[analysis.category]}
              </span>
              {analysis.riskFloorApplied && (
                <span className="rounded-full bg-[#e8eef5] px-3 py-1 font-mono text-[11px] font-semibold text-[#1e293b]">
                  Risk Floor ≥75
                </span>
              )}
              {analysis.analysisMode === "fallback_deterministic" && (
                <span className="rounded-full bg-[#e8eef5] px-3 py-1 font-mono text-[11px] font-semibold text-[#64748b]">
                  Fallback
                </span>
              )}
              <span className="font-mono text-[#64748b]">
                {analysis.maskedIdentifier}
              </span>
              <span className="text-[#64748b]">·</span>
              <Link
                href="/reports"
                className="font-semibold text-[#1e293b] underline decoration-[#1e293b]/35 underline-offset-4 hover:decoration-[#1e293b]"
              >
                {analysis.similarCount} laporan serupa
              </Link>
            </div>

            <div className="mt-3 h-[5px] w-full rounded-full bg-[#e8eef5]">
              <div
                className="h-full rounded-full bg-[#1e293b]"
                style={{
                  width: spectrumPercent !== null ? `${spectrumPercent}%` : "0%",
                  transition: "width 550ms cubic-bezier(0.16, 1, 0.3, 1)",
                }}
              />
            </div>

            {/* ADAPTIVE CLARIFICATION BLOCK */}
            {analysis.needsClarification && (
              <div className="mt-6 rounded-[24px] border-2 border-[#3b66d4]/25 bg-[#e8eef5]/75 p-5">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#3b66d4]">
                  Klarifikasi Adaptif AI · risk_score: null
                </p>
                <ol className="mt-2.5 list-decimal space-y-1.5 pl-5 text-[14px] font-medium text-[#1e293b]">
                  {analysis.clarificationQuestions.map((q, idx) => (
                    <li key={idx}>{q}</li>
                  ))}
                </ol>
                <form onSubmit={handleClarifySubmit} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                  <input
                    type="text"
                    value={clarificationReply}
                    onChange={(e) => setClarificationReply(e.target.value)}
                    placeholder="Jawab singkat konteksnya (misal: mengaku kurir kirim .apk)..."
                    className="focus-ink min-h-[44px] flex-1 rounded-full border border-[#3b66d4]/25 bg-white px-4 text-[13.5px] text-[#1e293b]"
                  />
                  <button
                    type="submit"
                    disabled={!clarificationReply.trim() || isStreaming}
                    className="focus-ink inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-full bg-[#3b66d4] px-5 text-[13.5px] font-semibold text-white hover:bg-[#2d54b8] disabled:opacity-45"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Lanjutkan</span>
                  </button>
                </form>
              </div>
            )}

            {/* Annotated Message Anatomy */}
            <div className="mt-6 rounded-[22px] bg-[#e8eef5] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] font-semibold text-[#64748b]">
                <span>Anatomi Bukti Pesan</span>
                <span>Klik sorotan untuk detail</span>
              </div>
              <p className="mt-2.5 text-[14.5px] leading-[1.75] text-[#1e293b]">
                {analysis.annotatedSegments.map((seg, idx) => {
                  if (seg.type === "defanged_url") {
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveSegmentNote(seg.note ?? null)}
                        className="mx-0.5 inline cursor-pointer rounded-md bg-white px-2 py-0.5 font-mono text-[13px] font-semibold text-[#1e293b] underline decoration-[#1e293b]/35 underline-offset-4 transition-colors hover:bg-[#d9e3f0]"
                      >
                        {seg.text}
                      </button>
                    );
                  }
                  if (seg.type === "urgency" || seg.type === "money_pressure") {
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveSegmentNote(seg.note ?? null)}
                        className="mx-0.5 inline cursor-pointer rounded-md bg-[#d9e3f0]/80 px-1.5 py-0.5 text-left font-medium text-[#1e293b] transition-colors hover:bg-[#d9e3f0]"
                      >
                        {seg.text}
                      </button>
                    );
                  }
                  if (seg.type === "injection") {
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveSegmentNote(seg.note ?? null)}
                        className="mx-0.5 inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-white/80 px-2 py-0.5 text-[12.5px] text-[#64748b] transition-colors hover:bg-white"
                      >
                        <span className="line-through">{seg.text}</span>
                        <span className="font-mono text-[10px] font-bold text-[#1e293b]">
                          [DIISOLASI]
                        </span>
                      </button>
                    );
                  }
                  return <span key={idx}>{seg.text}</span>;
                })}
              </p>
              {activeSegmentNote && (
                <p className="mt-3 rounded-full bg-white px-3.5 py-1.5 text-[12px] font-medium text-[#1e293b]">
                  {activeSegmentNote}
                </p>
              )}
            </div>

            {/* Indicator Pills + Explanation */}
            <div className="mt-5 flex flex-wrap gap-2">
              {analysis.indicatorDetails.map((ind) => {
                const selected = activeIndicator?.id === ind.id;
                return (
                  <button
                    key={ind.id}
                    type="button"
                    onClick={() => setSelectedIndicatorId(ind.id)}
                    className={`focus-ink inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-full px-3.5 text-[12.5px] font-semibold transition-all ${
                      selected
                        ? "bg-[#1e293b] text-white"
                        : "bg-[#e8eef5] text-[#1e293b] hover:bg-[#d9e3f0]"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        selected ? "bg-white" : "bg-[#1e293b]"
                      }`}
                    />
                    <span>{ind.label}</span>
                  </button>
                );
              })}
            </div>
            {activeIndicator && (
              <p className="mt-2.5 text-[13.5px] leading-[1.6] text-[#64748b]">
                {activeIndicator.detail}
              </p>
            )}

            {/* 2 TrustCheck Deep-Navy Pill CTAs with Circular Arrow Badges */}
            <div className="mt-7 flex flex-wrap gap-3">
              <a
                href="#bento-aksi"
                className="focus-ink group inline-flex min-h-[46px] items-center gap-3 rounded-full bg-[#1e293b] py-1.5 pl-5 pr-2 text-[14px] font-semibold text-white transition-colors hover:bg-[#334155]"
              >
                <span>Lihat jejak AI Agent</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/16 transition-transform group-hover:translate-x-0.5">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </a>

              <a
                href="#bento-aksi"
                onClick={() => setRescueTab("emergency")}
                className="focus-ink group inline-flex min-h-[46px] items-center gap-3 rounded-full bg-[#1e293b] py-1.5 pl-5 pr-2 text-[14px] font-semibold text-white transition-colors hover:bg-[#334155]"
              >
                <span>Terlanjur klik? Darurat 5 Mnt</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/16 transition-transform group-hover:translate-x-0.5">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          BAND 5: ICY MIST GLASS BAND — Multi-Input Lookup
         ===================================================================== */}
      <section
        id="cek-bukti"
        className="scroll-mt-[76px] bg-[#e8eef5] py-20 sm:py-24"
      >
        <div className="mx-auto max-w-[820px] px-5 text-center sm:px-10">
          <h2 className="font-heading text-[32px] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#1e293b] sm:text-[42px]">
            Mau cek bukti lainnya?
          </h2>
          <p className="mt-3 text-[15.5px] text-[#64748b]">
            Pilih mode bukti di bawah — pesan WA, tautan, screenshot (≤ 3 MB), atau nomor rekening.
          </p>

          {/* 4 Mode Pills */}
          <div
            role="tablist"
            aria-label="Mode input pemeriksaan"
            className="mt-6 flex flex-wrap items-center justify-center gap-2"
          >
            {INPUT_TABS.map((tab) => {
              const active = inputType === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => onInputTypeChange(tab.id)}
                  className={`focus-ink min-h-[42px] cursor-pointer rounded-full px-4 text-[13.5px] font-semibold transition-all ${
                    active
                      ? "bg-[#1e293b] text-white shadow-sm"
                      : "bg-white text-[#1e293b] hover:bg-[#f8fafc]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Solid Evidence Box */}
          <div className="mt-6 rounded-[28px] bg-white p-4 text-left shadow-[0_14px_34px_-16px_rgba(30,41,59,0.12)] sm:p-5">
            <textarea
              rows={3}
              value={inputText}
              onChange={(e) => onInputTextChange(e.target.value)}
              placeholder={activeTabMeta.placeholder}
              className="focus-ink w-full resize-y rounded-[18px] bg-[#f8fafc] p-3.5 text-[14.5px] text-[#1e293b] placeholder:text-[#64748b] focus:outline-none"
            />

            {screenshotError && (
              <p className="mt-2.5 flex items-center gap-1.5 text-[12.5px] font-semibold text-[#d92d20]">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{screenshotError}</span>
              </p>
            )}

            {/* Blurred Screenshot Envelope */}
            {screenshotFile && screenshotUrl && (
              <div className="mt-3 flex flex-col gap-3 rounded-[18px] bg-[#e8eef5] p-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="relative h-14 w-16 shrink-0 overflow-hidden rounded-[12px] bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={screenshotUrl}
                      alt="Pratinjau amplop screenshot"
                      className={`h-full w-full object-cover transition-all ${
                        revealEnvelope ? "blur-0" : "scale-105 blur-md"
                      }`}
                    />
                    {!revealEnvelope && (
                      <span className="absolute inset-0 flex items-center justify-center bg-[#1e293b]/25 text-white">
                        <Lock className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-semibold text-[#1e293b]">
                      {screenshotFile.name}
                    </p>
                    <p className="font-mono text-[11px] text-[#64748b]">
                      {(screenshotFile.size / 1024).toFixed(0)} KB ·{" "}
                      {revealEnvelope ? "Amplop terbuka" : "Amplop diburkan"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setRevealEnvelope((v) => !v)}
                    className="focus-ink inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full bg-white px-3.5 text-[12px] font-semibold text-[#1e293b]"
                  >
                    {revealEnvelope ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        <span>Tutup</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        <span>Lihat</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRevealEnvelope(false);
                      onRemoveScreenshot();
                    }}
                    className="focus-ink inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-full bg-white px-3 text-[12px] font-semibold text-[#d92d20]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Hapus</span>
                  </button>
                </div>
              </div>
            )}

            <div className="mt-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 text-[13px] font-medium text-[#64748b]">
                <input
                  type="checkbox"
                  checked={emergencyChecked}
                  onChange={(e) => onEmergencyCheckedChange(e.target.checked)}
                  className="h-4 w-4 accent-[#d92d20]"
                />
                <span>
                  Sudah terlanjur klik / transfer{" "}
                  <strong className="text-[#d92d20]">(Mode Darurat)</strong>
                </span>
              </label>

              <div className="flex flex-wrap items-center justify-end gap-2.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onUploadScreenshot(file);
                    e.target.value = "";
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="focus-ink inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-[#e8eef5] px-4 text-[13px] font-semibold text-[#1e293b] hover:bg-[#d9e3f0]"
                >
                  <ImagePlus className="h-4 w-4 text-[#1e293b]" />
                  <span>Unggah Gambar</span>
                </button>

                <button
                  type="button"
                  onClick={onRunCheck}
                  disabled={isStreaming}
                  className="focus-ink inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-[#1e293b] px-6 text-[13.5px] font-semibold text-white hover:bg-[#334155] disabled:opacity-65"
                >
                  {isStreaming ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Membedah...</span>
                    </>
                  ) : (
                    <>
                      <span>Bedah Bukti</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          BAND 6: ASYMMETRIC GLASS BENTO GRID (Flush-Height Left & Right Columns!)
         ===================================================================== */}
      <section
        id="bento-aksi"
        className="scroll-mt-[76px] bg-[#f8fafc] py-20 sm:py-28"
      >
        <div className="mx-auto max-w-[1280px] px-5 sm:px-10">
          <h2 className="font-heading text-[34px] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#1e293b] sm:text-[42px]">
            Transparansi &amp; aksi penyelamatan
          </h2>
          <p className="mt-2.5 max-w-[600px] text-[15.5px] text-[#64748b]">
            Lihat bagaimana AI Agent mengambil keputusan langkah demi langkah, lalu
            tentukan tindakan akhir di tanganmu.
          </p>

          <div className="mt-10 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
            {/* LEFT TALL CARD (6 cols): Solid Dark Slate — Live AI Agent Plan & Trace */}
            <div className="flex h-full flex-col justify-between rounded-[28px] bg-[#1e293b] p-6 text-white shadow-xl sm:p-7 lg:col-span-6">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 font-mono text-[11px] font-semibold text-[#bfdbfe]">
                    {analysis.analysisMode === "fallback_deterministic"
                      ? "fallback_deterministic"
                      : "SSE · gemini-2.5-flash"}
                  </span>
                  {isStreaming && (
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#bfdbfe]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Live
                    </span>
                  )}
                </div>

                <h3 className="mt-4 font-heading text-[26px] font-extrabold leading-[1.1] tracking-[-0.02em] text-white">
                  Rencana &amp; Jejak AI Agent
                </h3>
                <p className="mt-2 text-[13.5px] leading-[1.55] text-white/80">
                  {analysis.agentReasoning}
                </p>

                <ol className="mt-5 space-y-2.5">
                  {displayedTraces.map((trace, idx) => {
                    const planItem = analysis.agentPlan.find(
                      (p) => p.tool === trace.tool,
                    );
                    const isSkipped = trace.status === "skipped";
                    const isWaiting = trace.status === "waiting_human";
                    return (
                      <li
                        key={`${trace.tool}-${idx}`}
                        className={`rounded-[16px] border border-white/10 bg-white/[0.07] px-4 py-3 ${
                          isSkipped ? "opacity-55" : ""
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 font-mono text-[12px] font-semibold text-white">
                            <span className="text-[#93c5fd]">0{idx + 1}</span>
                            <span className={isSkipped ? "line-through" : ""}>
                              {trace.tool}()
                            </span>
                          </span>
                          <span className="font-mono text-[11px] text-white/80 tabular">
                            {isSkipped
                              ? "dilewati"
                              : isWaiting
                                ? "tunggu user"
                                : `${trace.durationMs ?? 0}ms`}
                          </span>
                        </div>
                        {planItem && (
                          <p className="mt-0.5 text-[12.5px] font-semibold text-[#dbeafe]">
                            {planItem.label}
                          </p>
                        )}
                        <p className="mt-0.5 text-[12px] leading-[1.45] text-white/75">
                          {trace.summary}
                        </p>
                      </li>
                    );
                  })}
                </ol>
              </div>

              <div className="mt-6 pt-1">
                <Link
                  href="/reports"
                  className="focus-ink group inline-flex min-h-[42px] items-center gap-2.5 rounded-full bg-white py-1.5 pl-4 pr-2 text-[13px] font-semibold text-[#1e293b] transition-colors hover:bg-[#e8eef5]"
                >
                  <span>Buka arsip laporan publik</span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1e293b] text-white">
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
              </div>
            </div>

            {/* RIGHT STACKED BENTO (6 cols): Stretches flush to match left tall card! */}
            <div className="flex h-full flex-col gap-6 lg:col-span-6">
              {/* TRUSTCHECK COBALT CARD (#3B66D4): Human-in-the-Loop Decision Gate */}
              <div className="rounded-[28px] bg-[#3b66d4] p-6 text-white shadow-lg sm:p-7">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-white px-3 py-1 text-[11.5px] font-bold text-[#1e293b]">
                    Human-in-the-Loop
                  </span>
                  <span className="text-[12px] text-white/85">
                    Keputusan akhir di kamu
                  </span>
                </div>

                <h3 className="mt-4 font-heading text-[26px] font-extrabold leading-[1.12] tracking-[-0.02em]">
                  Laporkan atau tandai aman
                </h3>

                {reportState.status === "reported" ? (
                  <div className="mt-4 space-y-3 rounded-[20px] bg-white p-4 text-[#1e293b]">
                    <div className="flex items-start gap-2.5">
                      <Webhook className="mt-0.5 h-4 w-4 shrink-0 text-[#15803d]" />
                      <div>
                        <p className="text-[13.5px] font-bold text-[#15803d]">
                          Masuk Antrean Moderasi · Webhook OK
                        </p>
                        <p className="mt-0.5 text-[12px] text-[#64748b]">
                          Ref <code className="font-mono font-semibold">{reportState.reportCode}</code>{" "}
                          terkirim ({reportState.webhookTime}). Buka{" "}
                          <Link href="/moderation" className="font-semibold text-[#3b66d4] underline">
                            /moderation
                          </Link>
                          .
                        </p>
                      </div>
                    </div>

                    <div className="rounded-[14px] bg-[#e8eef5] p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] font-bold text-[#1e293b]">
                          Draf Laporan Resmi (IASC OJK / Bank)
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            copyToClipboard(reportState.draft ?? "", "draft")
                          }
                          className="focus-ink inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-full bg-[#1e293b] px-3 text-[11.5px] font-semibold text-white"
                        >
                          {copiedDraft ? (
                            <>
                              <ClipboardCheck className="h-3.5 w-3.5 text-[#93c5fd]" />
                              <span>Tersalin</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              <span>Salin Draf</span>
                            </>
                          )}
                        </button>
                      </div>
                      <pre className="mt-2 max-h-[120px] overflow-auto whitespace-pre-wrap font-mono text-[11px] leading-[1.5] text-[#1e293b]">
                        {reportState.draft}
                      </pre>
                    </div>
                  </div>
                ) : reportState.status === "marked_safe" ? (
                  <div className="mt-4 flex items-center justify-between gap-3 rounded-[18px] bg-white p-4 text-[#1e293b]">
                    <span className="flex items-center gap-2 text-[13.5px] font-semibold">
                      <Check className="h-4 w-4 text-[#15803d]" />
                      Ditandai aman (tidak masuk antrean moderasi).
                    </span>
                    <button
                      type="button"
                      onClick={() => setReportState({ status: "idle" })}
                      className="cursor-pointer text-[12px] font-semibold text-[#3b66d4] underline"
                    >
                      Urungkan
                    </button>
                  </div>
                ) : (
                  <div className="mt-4 space-y-3">
                    <input
                      type="text"
                      value={privateNote}
                      onChange={(e) => setPrivateNote(e.target.value)}
                      placeholder="Catatan privat untuk moderator (opsional)..."
                      className="focus-ink min-h-[44px] w-full rounded-full bg-white px-4 text-[13.5px] text-[#1e293b] placeholder:text-[#64748b]"
                    />

                    {screenshotFile && (
                      <label className="flex cursor-pointer items-start gap-2 text-[12px] text-white/90">
                        <input
                          type="checkbox"
                          checked={optInScreenshot}
                          onChange={(e) => setOptInScreenshot(e.target.checked)}
                          className="mt-0.5 h-4 w-4 accent-[#1e293b]"
                        />
                        <span>
                          Sertakan screenshot ({screenshotFile.name}) ke storage privat moderator saja
                        </span>
                      </label>
                    )}

                    {needLoginPrompt && demoRole === "guest" && (
                      <div className="rounded-[18px] bg-white p-3.5 text-[#1e293b]">
                        <p className="text-[12.5px] font-medium">
                          Melapor memerlukan akun agar tidak disalahgunakan. Aktifkan akun demo 1-klik:
                        </p>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={onQuickDemoUser}
                            className="focus-ink inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full bg-[#1e293b] px-4 text-[12px] font-semibold text-white"
                          >
                            <UserCheck className="h-3.5 w-3.5" />
                            <span>Masuk Demo User</span>
                          </button>
                          <Link
                            href="/login"
                            className="inline-flex min-h-[36px] items-center rounded-full bg-[#e8eef5] px-3.5 text-[12px] font-semibold text-[#1e293b]"
                          >
                            Login →
                          </Link>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={handleReportClick}
                        disabled={analysis.needsClarification}
                        className="focus-ink inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-white px-5 text-[13.5px] font-bold text-[#1e293b] transition-colors hover:bg-[#e8eef5] disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <ShieldAlert className="h-4 w-4 text-[#3b66d4]" />
                        <span>Laporkan ke Moderator</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setNeedLoginPrompt(false);
                          setReportState({ status: "marked_safe" });
                        }}
                        className="focus-ink inline-flex min-h-[44px] cursor-pointer items-center rounded-full border border-white/55 bg-white/14 px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-white/24"
                      >
                        Tandai Aman
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* SOLID MIST CARD: Skrip Balas & Darurat 5 Menit */}
              <div className="flex flex-1 flex-col rounded-[28px] border border-[#1e293b]/10 bg-[#e8eef5] p-6 text-[#1e293b] shadow-sm sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-heading text-[24px] font-extrabold tracking-[-0.02em]">
                      Penyelamatan cepat
                    </h3>
                    <p className="mt-1 text-[13px] text-[#64748b]">
                      Uji keaslian pengirim lewat skrip sopan, atau buka langkah darurat.
                    </p>
                  </div>
                  <div className="inline-flex rounded-full bg-white p-1 shadow-xs">
                    <button
                      type="button"
                      onClick={() => setRescueTab("script")}
                      className={`focus-ink min-h-[34px] cursor-pointer rounded-full px-3.5 text-[12px] font-bold transition-colors ${
                        rescueTab === "script"
                          ? "bg-[#1e293b] text-white"
                          : "text-[#1e293b]"
                      }`}
                    >
                      Skrip Balas
                    </button>
                    <button
                      type="button"
                      onClick={() => setRescueTab("emergency")}
                      className={`focus-ink min-h-[34px] cursor-pointer rounded-full px-3.5 text-[12px] font-bold transition-colors ${
                        rescueTab === "emergency"
                          ? "bg-[#d92d20] text-white"
                          : "text-[#d92d20]"
                      }`}
                    >
                      Darurat 5 Mnt
                    </button>
                  </div>
                </div>

                {rescueTab === "script" ? (
                  <div className="mt-5 flex flex-1 flex-col justify-between gap-4">
                    <p className="rounded-[18px] border border-[#1e293b]/6 bg-white/85 p-4 text-[14px] leading-[1.65] text-[#1e293b]">
                      &ldquo;
                      {analysis.suggestedAction.verificationScript ??
                        "Halo, mohon maaf saya hanya melanjutkan transaksi melalui platform atau rekening bersama resmi."}
                      &rdquo;
                    </p>
                    <div>
                      <button
                        type="button"
                        onClick={() =>
                          copyToClipboard(
                            analysis.suggestedAction.verificationScript ?? "",
                            "script",
                          )
                        }
                        className="focus-ink inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full bg-[#1e293b] px-5 text-[13px] font-semibold text-white hover:bg-[#334155]"
                      >
                        {copiedScript ? (
                          <>
                            <ClipboardCheck className="h-4 w-4 text-[#93c5fd]" />
                            <span>Skrip Tersalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-4 w-4" />
                            <span>Salin Skrip Balasan</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4">
                    <div className="flex flex-wrap gap-1.5">
                      {BANK_EMERGENCY_GUIDES.map((bank) => (
                        <button
                          key={bank.id}
                          type="button"
                          onClick={() => setSelectedBank(bank.id)}
                          className={`focus-ink min-h-[34px] cursor-pointer rounded-full px-3 text-[12px] font-bold transition-colors ${
                            selectedBank === bank.id
                              ? "bg-[#d92d20] text-white"
                              : "bg-white text-[#1e293b] hover:bg-[#f8fafc]"
                          }`}
                        >
                          {bank.id}
                        </button>
                      ))}
                    </div>

                    <div className="mt-3 rounded-[16px] bg-white p-3.5">
                      <p className="flex items-center gap-1.5 text-[13px] font-bold text-[#d92d20]">
                        <PhoneCall className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          {activeBankGuide.name}: {activeBankGuide.hotline}
                        </span>
                      </p>
                      <p className="mt-1 text-[12px] text-[#64748b]">
                        Rujukan lintas bank:{" "}
                        <strong className="text-[#1e293b]">IASC OJK (iasc.ojk.go.id / 157)</strong>
                      </p>
                    </div>

                    <ul className="mt-3 space-y-2">
                      {activeBankGuide.steps.map((step, i) => {
                        const key = `${activeBankGuide.id}-${i}`;
                        const checked = Boolean(checkedSteps[key]);
                        return (
                          <li key={key}>
                            <label className="flex cursor-pointer items-start gap-2 text-[12.5px] leading-[1.45] text-[#1e293b]">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) =>
                                  setCheckedSteps((prev) => ({
                                    ...prev,
                                    [key]: e.target.checked,
                                  }))
                                }
                                className="mt-0.5 h-4 w-4 shrink-0 accent-[#1e293b]"
                              />
                              <span className={checked ? "line-through opacity-60" : ""}>
                                {step}
                              </span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>

                    <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={handleRecordEmergency}
                        className="focus-ink inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full bg-[#d92d20] px-4 text-[12.5px] font-semibold text-white hover:bg-[#b42318]"
                      >
                        <span>Catat Aktivasi Darurat</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                      {emergencyRecordedAt && (
                        <span className="rounded-full bg-white px-3 py-1 font-mono text-[11px] font-bold text-[#15803d]">
                          Tercatat {emergencyRecordedAt}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          BAND 7: ELEVATED GLASS BANNER CARD
         ===================================================================== */}
      <section className="bg-[#f8fafc] pb-20 pt-2 sm:pb-24">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-10">
          <div className="flex flex-col items-start justify-between gap-6 rounded-[28px] border border-[#1e293b]/8 bg-white p-6 shadow-[0_18px_46px_-22px_rgba(30,41,59,0.16)] sm:flex-row sm:items-center sm:p-9">
            <div className="flex items-start gap-4 sm:items-center">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[16px] bg-[#e8eef5]">
                <TrustCheckLogoMark className="h-8 w-8" />
              </div>
              <div>
                <h2 className="font-heading text-[22px] font-extrabold tracking-[-0.02em] text-[#1e293b] sm:text-[26px]">
                  Cek arsip laporan terverifikasi komunitas
                </h2>
                <p className="mt-1 text-[14.5px] text-[#64748b]">
                  Cari nomor atau domain tersamar tanpa mengekspos data pribadi (HMAC-SHA256).
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/reports"
                className="focus-ink inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#1e293b] px-5 text-[13.5px] font-semibold text-white hover:bg-[#334155]"
              >
                <span>Arsip Laporan</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/privacy"
                className="focus-ink inline-flex min-h-[44px] items-center rounded-full bg-[#e8eef5] px-5 text-[13.5px] font-semibold text-[#1e293b] hover:bg-[#d9e3f0]"
              >
                Privasi &amp; UU PDP
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
