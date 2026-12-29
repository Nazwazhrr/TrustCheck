"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Eye,
  EyeOff,
  FileWarning,
  ImagePlus,
  Info,
  Loader2,
  Lock,
  MessageSquareWarning,
  PhoneCall,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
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

interface ForensicWorkbenchProps {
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
      "Tempel isi pesan WhatsApp, SMS, atau chat penjual (gunakan data sintetis untuk uji publik)...",
  },
  {
    id: "url",
    label: "Tautan",
    placeholder:
      "Tempel tautan mencurigakan, misal http://jnt-cek-paket.xyz/Resi_882.apk (aman, tidak dibuka di perangkatmu)...",
  },
  {
    id: "screenshot",
    label: "Screenshot ≤3MB",
    placeholder:
      "Tambahkan catatan singkat soal screenshot yang diunggah (opsional), lalu klik Bedah Bukti Sekarang...",
  },
  {
    id: "bank_account",
    label: "Nomor / Rekening",
    placeholder:
      "Masukkan nomor HP atau nomor rekening + kronologi singkat transaksi...",
  },
];

export function ForensicWorkbench({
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
}: ForensicWorkbenchProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [revealEnvelope, setRevealEnvelope] = useState(false);
  const [selectedIndicatorId, setSelectedIndicatorId] = useState<string | null>(null);
  const [selectedSegmentNote, setSelectedSegmentNote] = useState<string | null>(null);
  const [clarificationReply, setClarificationReply] = useState("");
  const [actionTab, setActionTab] = useState<"script" | "emergency">("script");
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

  // Reset per-analysis transient UI state when a new analysis session begins
  useEffect(() => {
    setSelectedIndicatorId(analysis.indicatorDetails[0]?.id ?? null);
    setSelectedSegmentNote(null);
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

  // Switch directly to emergency tab if user ticks "Sudah terlanjur klik/transfer"
  useEffect(() => {
    if (emergencyChecked) {
      setActionTab("emergency");
    }
  }, [emergencyChecked]);

  // Clear login prompt once user signs in as demo user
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

  function handleMarkSafeClick() {
    setNeedLoginPrompt(false);
    setReportState({ status: "marked_safe" });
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

  const riskBadge = (() => {
    if (analysis.needsClarification || analysis.riskScore === null) {
      return {
        label: "Perlu Klarifikasi",
        className: "bg-[#1d4ed8]/10 text-[#1d4ed8] border-[#1d4ed8]/20",
      };
    }
    if (analysis.riskLevel === "high") {
      return {
        label: "Indikasi Tinggi",
        className: "bg-[#d92d20]/10 text-[#d92d20] border-[#d92d20]/20",
      };
    }
    if (analysis.riskLevel === "medium") {
      return {
        label: "Waspada",
        className: "bg-[#d97706]/12 text-[#b45309] border-[#d97706]/25",
      };
    }
    return {
      label: "Indikasi Rendah",
      className: "bg-[#15803d]/10 text-[#15803d] border-[#15803d]/20",
    };
  })();

  const spectrumPercent =
    analysis.riskScore !== null
      ? Math.max(3, Math.min(97, analysis.riskScore))
      : null;

  return (
    <section
      id="meja-forensik"
      aria-label="Ruang Kerja Forensik TrustCheck"
      className="relative z-10 scroll-mt-[72px] rounded-t-[36px] bg-white pt-8 pb-16 shadow-[0_-22px_50px_-28px_rgba(15,30,46,0.14)] sm:pt-11 sm:pb-20"
    >
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
        {/* Top Disclaimer Strip + Workbench Title */}
        <div className="flex flex-col justify-between gap-4 pb-6 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-[11.5px] uppercase tracking-[0.08em] text-[#526476]">
              Ruang Kerja Forensik · Tanpa Login
            </p>
            <h2 className="mt-1 font-serif text-[32px] leading-[1.06] tracking-[-0.02em] text-[#0f1e2e] sm:text-[40px]">
              Bedah bukti sebelum uang berpindah.
            </h2>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-[#0f1e2e]/10 bg-[#f5f7f9] px-3.5 py-2 text-[12px] text-[#526476]">
            <Info className="h-3.5 w-3.5 shrink-0 text-[#0f1e2e]" />
            <span>
              Uji publik gunakan <strong className="font-medium text-[#0f1e2e]">data sintetis/fiktif</strong> · Indikasi awal, bukan vonis hukum
            </span>
          </div>
        </div>

        {/* Multi-Input Evidence Card */}
        <div className="rounded-[28px] border border-[#0f1e2e]/10 bg-[#f8fafb] p-4 shadow-[0_12px_36px_-22px_rgba(15,30,46,0.12)] sm:p-6">
          {/* 4 Input Mode Pill Tabs (fits cleanly at 390px without clipping) */}
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div
              role="tablist"
              aria-label="Mode input bukti"
              className="grid grid-cols-2 gap-1.5 sm:inline-flex sm:flex-wrap sm:rounded-full sm:border sm:border-[#0f1e2e]/8 sm:bg-white sm:p-1"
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
                    className={`focus-ink min-h-[44px] cursor-pointer rounded-full px-3.5 text-[13px] font-medium transition-all sm:min-h-[38px] sm:px-4 ${
                      active
                        ? "bg-[#0f1e2e] text-white shadow-sm"
                        : "border border-[#0f1e2e]/8 bg-white text-[#526476] hover:text-[#0f1e2e] sm:border-transparent sm:bg-transparent"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* 1-Click Demo Presets */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11.5px] font-medium text-[#526476]">Preset Demo:</span>
              {DEMO_PRESETS.map((preset) => {
                const active = activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectPreset(preset)}
                    className={`focus-ink min-h-[34px] cursor-pointer rounded-full border px-3 text-[12px] transition-colors ${
                      active
                        ? "border-[#0f1e2e] bg-[#0f1e2e] text-white"
                        : "border-[#0f1e2e]/12 bg-white text-[#334658] hover:border-[#0f1e2e]/30 hover:text-[#0f1e2e]"
                    }`}
                  >
                    {preset.chipLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Textarea & Optional Screenshot Drop/Envelope */}
          <div className="mt-4">
            <label htmlFor="evidence-textarea" className="sr-only">
              Isi bukti yang akan diperiksa
            </label>
            <textarea
              id="evidence-textarea"
              rows={3}
              value={inputText}
              onChange={(e) => onInputTextChange(e.target.value)}
              placeholder={activeTabMeta.placeholder}
              className="focus-ink w-full resize-y rounded-[20px] border border-[#0f1e2e]/10 bg-white px-4 py-3.5 text-[14.5px] leading-[1.55] text-[#0f1e2e] placeholder:text-[#7c8d9e]"
            />

            {/* Screenshot Drop Prompt (highlighted when Screenshot tab active and no file yet) */}
            {inputType === "screenshot" && !screenshotFile && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="focus-ink mt-3 flex w-full cursor-pointer items-center justify-center gap-3 rounded-[20px] border border-dashed border-[#0f1e2e]/22 bg-white px-4 py-5 text-left transition-colors hover:border-[#0f1e2e]/45 hover:bg-[#f5f7f9]"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e7eff2] text-[#0f1e2e]">
                  <ImagePlus className="h-5 w-5" />
                </span>
                <span>
                  <span className="block text-[13.5px] font-medium text-[#0f1e2e]">
                    Pilih tangkapan layar chat / bukti transfer
                  </span>
                  <span className="block text-[12px] text-[#526476]">
                    Format JPG, PNG, atau WEBP · Maksimal 3 MB · Tidak dipublikasikan tanpa izinmu
                  </span>
                </span>
              </button>
            )}

            {/* Screenshot Validation Error */}
            {screenshotError && (
              <p className="mt-2.5 flex items-center gap-1.5 text-[12.5px] font-medium text-[#d92d20]">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{screenshotError}</span>
              </p>
            )}

            {/* Blurred Screenshot Evidence Envelope */}
            {screenshotFile && screenshotUrl && (
              <div className="mt-3 flex flex-col gap-3 rounded-[20px] border border-[#0f1e2e]/10 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3.5">
                  <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-[12px] border border-[#0f1e2e]/10 bg-[#f5f7f9]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={screenshotUrl}
                      alt="Pratinjau amplop screenshot bukti"
                      className={`h-full w-full object-cover transition-all duration-300 ${
                        revealEnvelope ? "blur-0" : "scale-105 blur-md"
                      }`}
                    />
                    {!revealEnvelope && (
                      <div className="absolute inset-0 flex items-center justify-center bg-[#0f1e2e]/25 text-white">
                        <Lock className="h-4 w-4" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-medium text-[#0f1e2e]">
                      {screenshotFile.name}
                    </p>
                    <p className="font-mono text-[11.5px] text-[#526476] tabular">
                      {(screenshotFile.size / 1024).toFixed(0)} KB · Amplop Privat (
                      {revealEnvelope ? "Terbuka" : "Diburkan"})
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setRevealEnvelope((v) => !v)}
                    className="focus-ink inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full border border-[#0f1e2e]/12 bg-[#f5f7f9] px-3.5 text-[12.5px] font-medium text-[#0f1e2e] hover:bg-[#e7eff2]"
                  >
                    {revealEnvelope ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        <span>Tutup Amplop</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        <span>Lihat Amplop</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRevealEnvelope(false);
                      onRemoveScreenshot();
                    }}
                    aria-label="Hapus gambar screenshot"
                    className="focus-ink inline-flex min-h-[40px] cursor-pointer items-center gap-1 rounded-full border border-[#d92d20]/20 bg-[#d92d20]/6 px-3 text-[12.5px] font-medium text-[#d92d20] hover:bg-[#d92d20]/12"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Hapus</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Controls Row: Emergency Checkbox + Upload + Primary Submit */}
          <div className="mt-4 flex flex-col justify-between gap-3.5 pt-1 md:flex-row md:items-center">
            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 text-[13px] text-[#334658] select-none">
              <input
                type="checkbox"
                checked={emergencyChecked}
                onChange={(e) => onEmergencyCheckedChange(e.target.checked)}
                className="h-4 w-4 rounded border-[#0f1e2e]/25 accent-[#d92d20]"
              />
              <span>
                Sudah terlanjur klik tautan / kirim transfer{" "}
                <strong className="font-medium text-[#d92d20]">
                  (Aktifkan Mode Darurat 5 Menit)
                </strong>
              </span>
            </label>

            <div className="flex flex-wrap items-center gap-2.5">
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
                className="focus-ink inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-[#0f1e2e]/14 bg-white px-4 text-[13.5px] font-medium text-[#0f1e2e] transition-colors hover:bg-[#f5f7f9]"
              >
                <ImagePlus className="h-4 w-4 text-[#526476]" />
                <span>+ Lampiran Gambar</span>
              </button>

              <button
                type="button"
                onClick={onRunCheck}
                disabled={isStreaming}
                className="focus-ink inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-[#0f1e2e] px-6 text-[13.5px] font-medium text-white shadow-[0_10px_24px_-10px_rgba(15,30,46,0.5)] transition-all hover:bg-[#1a2e44] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isStreaming ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Agen Membedah...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>Bedah Bukti Sekarang</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* 2-Column Forensic Results Layout (7 cols Evidence Sheet + 5 cols Agent Trace & HITL) */}
        <div className="mt-8 grid grid-cols-1 items-start gap-7 lg:grid-cols-12">
          {/* LEFT 7 COLS: LEMBAR BEDAH BUKTI */}
          <div className="rounded-[28px] border border-[#0f1e2e]/10 bg-white p-5 shadow-[0_16px_42px_-26px_rgba(15,30,46,0.12)] sm:p-7 lg:sticky lg:top-[92px] lg:col-span-7">
            {/* Score + Calibrated 6px Risk Spectrum Header */}
            <div className="flex flex-col justify-between gap-4 border-b border-[#0f1e2e]/8 pb-6 sm:flex-row sm:items-start">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-medium ${riskBadge.className}`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                    {riskBadge.label}
                  </span>

                  <span className="inline-flex items-center rounded-full bg-[#f5f7f9] px-3 py-1 text-[12px] font-medium text-[#0f1e2e]">
                    {CATEGORY_LABELS[analysis.category]}
                  </span>

                  {analysis.riskFloorApplied && (
                    <span
                      title={analysis.riskFloorReason}
                      className="inline-flex items-center gap-1 rounded-full border border-[#d92d20]/20 bg-[#d92d20]/6 px-2.5 py-1 font-mono text-[11px] text-[#d92d20]"
                    >
                      Risk Floor ≥75
                    </span>
                  )}

                  {analysis.analysisMode === "fallback_deterministic" && (
                    <span className="inline-flex items-center rounded-full border border-[#d97706]/25 bg-[#d97706]/10 px-2.5 py-1 font-mono text-[11px] text-[#b45309]">
                      Fallback Deterministik
                    </span>
                  )}
                </div>

                {/* Masked Identifier + Community Matches */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12.5px] text-[#526476]">
                  <span className="inline-flex items-center gap-1.5">
                    Target tersamar:
                    <code className="rounded-md bg-[#f5f7f9] px-2 py-0.5 font-mono text-[12px] text-[#0f1e2e]">
                      {analysis.maskedIdentifier}
                    </code>
                  </span>

                  <span className="text-[#0f1e2e]/20">·</span>

                  <Link
                    href="/reports"
                    className="font-medium text-[#0f1e2e] underline decoration-[#0f1e2e]/25 underline-offset-4 transition-colors hover:decoration-[#0f1e2e]"
                  >
                    {analysis.similarCount} laporan serupa
                    {analysis.duplicateCandidate
                      ? ` (${analysis.duplicateCandidate})`
                      : ""}
                  </Link>
                </div>
              </div>

              {/* Tabular Risk Score (NO generic donut ring!) */}
              <div className="flex items-baseline gap-1 sm:text-right">
                {analysis.riskScore !== null ? (
                  <>
                    <span className="font-serif text-[56px] leading-none tracking-[-0.03em] text-[#0f1e2e] tabular">
                      {analysis.riskScore}
                    </span>
                    <span className="font-mono text-[14px] text-[#526476]">/100</span>
                  </>
                ) : (
                  <div className="rounded-2xl border border-[#1d4ed8]/20 bg-[#1d4ed8]/6 px-3.5 py-2 text-right">
                    <span className="block font-mono text-[11px] uppercase tracking-[0.06em] text-[#1d4ed8]">
                      Skor Ditahan
                    </span>
                    <span className="font-serif text-[26px] leading-none text-[#0f1e2e]">
                      Menunggu Info
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Calibrated 6px Multi-Segment Risk Spectrum Track */}
            <div className="mt-5">
              <div className="flex items-center justify-between text-[11px] font-mono text-[#526476]">
                <span>0 · Rendah</span>
                <span>40 · Waspada</span>
                <span>75+ · Risiko Tinggi</span>
              </div>
              <div className="relative mt-2 h-[7px] w-full rounded-full bg-[#eef2f5]">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: spectrumPercent !== null ? `${spectrumPercent}%` : "0%",
                    background:
                      "linear-gradient(90deg, #15803d 0%, #d97706 52%, #d92d20 100%)",
                    transition: "width 600ms cubic-bezier(0.16, 1, 0.3, 1)",
                  }}
                />
                {spectrumPercent !== null && (
                  <span
                    aria-hidden="true"
                    style={{
                      left: `${spectrumPercent}%`,
                      transition: "left 600ms cubic-bezier(0.16, 1, 0.3, 1)",
                    }}
                    className="absolute top-1/2 h-[15px] w-[15px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[2.5px] border-white bg-[#0f1e2e] shadow-[0_2px_8px_rgba(15,30,46,0.35)]"
                  />
                )}
              </div>
              <p className="mt-3 text-[13.5px] leading-[1.6] text-[#334658]">
                {analysis.publicSummary}
              </p>
              <p className="mt-1.5 font-mono text-[11px] text-[#526476]">
                Indikasi Risiko Awal — Bukan Bukti atau Vonis Hukum.
              </p>
            </div>

            {/* ADAPTIVE CLARIFICATION PANEL (When needsClarification = true) */}
            {analysis.needsClarification && (
              <div className="mt-6 rounded-[22px] border border-[#1d4ed8]/22 bg-[#1d4ed8]/[0.04] p-5">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1d4ed8]/12 text-[#1d4ed8]">
                    <MessageSquareWarning className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-[15px] font-semibold text-[#0f1e2e]">
                      Klarifikasi Adaptif AI — Bukti Belum Cukup
                    </h3>
                    <p className="mt-1 text-[13px] leading-[1.55] text-[#526476]">
                      Agen menolak mengarang skor (<code className="font-mono text-[#1d4ed8]">risk_score: null</code>).
                      Jawab singkat pertanyaan berikut untuk melanjutkan sesi melalui{" "}
                      <code className="font-mono text-[#0f1e2e]">parent_check_id</code>:
                    </p>
                  </div>
                </div>

                <ol className="mt-3.5 space-y-2 pl-11 text-[13.5px] text-[#0f1e2e] list-decimal">
                  {analysis.clarificationQuestions.map((q, idx) => (
                    <li key={idx} className="leading-[1.5]">
                      {q}
                    </li>
                  ))}
                </ol>

                <form onSubmit={handleClarifySubmit} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                  <input
                    type="text"
                    value={clarificationReply}
                    onChange={(e) => setClarificationReply(e.target.value)}
                    placeholder="Contoh: Dia mengaku kurir paket lalu kirim file .apk dan mendesak 1 jam..."
                    className="focus-ink min-h-[44px] flex-1 rounded-full border border-[#1d4ed8]/25 bg-white px-4 text-[13.5px] text-[#0f1e2e] placeholder:text-[#7a8b9c]"
                  />
                  <button
                    type="submit"
                    disabled={!clarificationReply.trim() || isStreaming}
                    className="focus-ink inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#1d4ed8] px-5 text-[13.5px] font-medium text-white transition-colors hover:bg-[#1e40af] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Lanjutkan Analisis</span>
                  </button>
                </form>
              </div>
            )}

            {/* ANATOMI PESAN (Interactive Highlighted Evidence Anatomy) */}
            <div className="mt-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[#526476]">
                  Anatomi Bukti Pesan
                </h3>
                <div className="flex flex-wrap items-center gap-3 text-[11.5px] text-[#526476]">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-[#d92d20]" />
                    URL Di-defang
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-[#d97706]" />
                    Tekanan / Desakan
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-[#526476]" />
                    Prompt Injection Diisolasi
                  </span>
                </div>
              </div>

              <div className="mt-2.5 rounded-[20px] border border-[#0f1e2e]/8 bg-[#f8fafb] p-4 text-[14px] leading-[1.75] text-[#0f1e2e]">
                {analysis.annotatedSegments.map((seg, idx) => {
                  if (seg.type === "defanged_url") {
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSelectedSegmentNote(seg.note ?? null)}
                        title={seg.note}
                        className="mx-0.5 inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#d92d20]/25 bg-[#d92d20]/10 px-2 py-0.5 font-mono text-[12.5px] text-[#b42318] transition-colors hover:bg-[#d92d20]/18"
                      >
                        <FileWarning className="h-3.5 w-3.5 shrink-0" />
                        <span>{seg.text}</span>
                      </button>
                    );
                  }
                  if (seg.type === "urgency" || seg.type === "money_pressure") {
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSelectedSegmentNote(seg.note ?? null)}
                        title={seg.note}
                        className="mx-0.5 inline cursor-pointer rounded-md bg-[#d97706]/16 px-1.5 py-0.5 text-left text-[#7c2d12] underline decoration-[#d97706]/50 decoration-dotted underline-offset-4 transition-colors hover:bg-[#d97706]/26"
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
                        onClick={() => setSelectedSegmentNote(seg.note ?? null)}
                        title={seg.note}
                        className="mx-0.5 inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#0f1e2e]/14 bg-[#0f1e2e]/6 px-2 py-0.5 text-[12.5px] text-[#526476]"
                      >
                        <span className="line-through">{seg.text}</span>
                        <span className="rounded bg-[#0f1e2e] px-1.5 py-0.5 font-mono text-[9.5px] font-medium uppercase tracking-wider text-white no-underline">
                          DIISOLASI
                        </span>
                      </button>
                    );
                  }
                  return <span key={idx}>{seg.text}</span>;
                })}
              </div>

              {selectedSegmentNote && (
                <div className="mt-2.5 flex items-center justify-between gap-2 rounded-[14px] border border-[#0f1e2e]/10 bg-[#f5f7f9] px-3.5 py-2 text-[12.5px] text-[#0f1e2e]">
                  <span>
                    <strong className="font-medium">Catatan Segmen:</strong>{" "}
                    {selectedSegmentNote}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedSegmentNote(null)}
                    className="cursor-pointer text-[11.5px] text-[#526476] hover:text-[#0f1e2e]"
                  >
                    Tutup
                  </button>
                </div>
              )}
            </div>

            {/* CLICKABLE INDICATOR PILLS + EXPLANATION */}
            <div className="mt-6">
              <h3 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[#526476]">
                Indikator Bukti Terdeteksi ({analysis.indicatorDetails.length})
              </h3>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {analysis.indicatorDetails.map((ind) => {
                  const selected = activeIndicator?.id === ind.id;
                  const dotColor =
                    ind.severity === "critical"
                      ? "bg-[#d92d20]"
                      : ind.severity === "warning"
                        ? "bg-[#d97706]"
                        : "bg-[#1d4ed8]";
                  return (
                    <button
                      key={ind.id}
                      type="button"
                      onClick={() => setSelectedIndicatorId(ind.id)}
                      className={`focus-ink inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-full border px-3.5 text-[12.5px] font-medium transition-all ${
                        selected
                          ? "border-[#0f1e2e] bg-[#0f1e2e] text-white"
                          : "border-[#0f1e2e]/12 bg-white text-[#334658] hover:border-[#0f1e2e]/30 hover:bg-[#f5f7f9]"
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          selected ? "bg-white" : dotColor
                        }`}
                      />
                      <span>{ind.label}</span>
                    </button>
                  );
                })}
              </div>

              {activeIndicator && (
                <div className="mt-3 rounded-[18px] border border-[#0f1e2e]/8 bg-[#f5f7f9] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13.5px] font-semibold text-[#0f1e2e]">
                      {activeIndicator.label}
                    </span>
                    <span className="font-mono text-[11px] uppercase text-[#526476]">
                      {activeIndicator.severity === "critical"
                        ? "Kritis"
                        : activeIndicator.severity === "warning"
                          ? "Waspada"
                          : "Konteks"}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[13.5px] leading-[1.58] text-[#334658]">
                    {activeIndicator.detail}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT 5 COLS: RENCANA AGEN + LIVE TRACE & GERBANG KEPUTUSAN MANUSIA (HITL) */}
          <div className="space-y-6 lg:col-span-5">
            {/* DARK INK AGENT PLAN & LIVE SSE TRACE CARD */}
            <div className="rounded-[26px] bg-[#0f1e2e] p-5 text-white shadow-[0_22px_48px_-20px_rgba(15,30,46,0.42)] sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isStreaming
                        ? "animate-pulse bg-[#38bdf8]"
                        : analysis.needsClarification
                          ? "bg-[#60a5fa]"
                          : "bg-[#4ade80]"
                    }`}
                  />
                  <h3 className="text-[14px] font-medium tracking-[-0.01em] text-white">
                    Rencana &amp; Jejak AI Agent
                  </h3>
                </div>
                <span className="rounded-full border border-white/15 bg-white/8 px-2.5 py-0.5 font-mono text-[11px] text-white/80">
                  {analysis.analysisMode === "fallback_deterministic"
                    ? "fallback_deterministic"
                    : "SSE · gemini-2.5-flash"}
                </span>
              </div>

              {/* Dynamic Agent Plan (agent_plan) */}
              <div className="mt-4 rounded-[18px] border border-white/10 bg-white/[0.04] p-3.5">
                <p className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-white/55">
                  Rencana Adaptif (agent_plan)
                </p>
                <ol className="mt-2 space-y-1.5 text-[12.5px] text-white/85">
                  {analysis.agentPlan.map((step, i) => (
                    <li key={step.id} className="flex items-start gap-2">
                      <span className="mt-0.5 font-mono text-[11px] text-white/45 tabular">
                        0{i + 1}
                      </span>
                      <span>
                        <span className="font-medium text-white">{step.label}</span>
                        <span className="block text-[11.5px] text-white/55">
                          {step.reason}
                        </span>
                      </span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Live Streaming Tool Trace */}
              <div className="mt-4 space-y-2.5">
                <p className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-white/55">
                  Eksekusi Tool Calling
                </p>
                {displayedTraces.map((trace, idx) => {
                  const isSkipped = trace.status === "skipped";
                  const isWaiting = trace.status === "waiting_human";
                  return (
                    <div
                      key={`${trace.tool}-${idx}`}
                      className={`rounded-[16px] border px-3.5 py-2.5 ${
                        isSkipped
                          ? "border-white/8 bg-white/[0.02] opacity-65"
                          : isWaiting
                            ? "border-[#60a5fa]/35 bg-[#1d4ed8]/20"
                            : "border-white/10 bg-white/[0.06]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 font-mono text-[12px] font-medium text-white">
                          {isSkipped ? (
                            <span className="text-white/45">—</span>
                          ) : isWaiting ? (
                            <span className="h-2 w-2 rounded-full bg-[#60a5fa]" />
                          ) : (
                            <Check className="h-3.5 w-3.5 text-[#4ade80]" />
                          )}
                          <span>{trace.tool}()</span>
                        </span>
                        <span className="font-mono text-[11px] text-white/55 tabular">
                          {isSkipped
                            ? "dilewati"
                            : isWaiting
                              ? "tunggu user"
                              : `${trace.durationMs ?? 0}ms`}
                        </span>
                      </div>
                      <p className="mt-1 text-[12px] leading-[1.45] text-white/75">
                        {trace.summary}
                      </p>
                    </div>
                  );
                })}

                {isStreaming && (
                  <div className="flex items-center gap-2 rounded-[14px] border border-white/10 bg-white/[0.04] px-3.5 py-2.5 font-mono text-[12px] text-[#7dd3fc]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Menjalankan langkah berikutnya...</span>
                  </div>
                )}
              </div>
            </div>

            {/* HUMAN-IN-THE-LOOP (HITL) DECISION & RESCUE CARD */}
            <div className="rounded-[26px] border border-[#0f1e2e]/10 bg-[#f8fafb] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#526476]">
                    Human-in-the-Loop
                  </p>
                  <h3 className="mt-0.5 text-[16px] font-semibold text-[#0f1e2e]">
                    Aksi &amp; Keputusan Akhir di Kamu
                  </h3>
                </div>
                <ShieldCheck className="h-5 w-5 text-[#0f1e2e]" />
              </div>

              {/* Switcher: Skrip Balas vs Darurat 5 Mnt */}
              <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-full border border-[#0f1e2e]/10 bg-white p-1">
                <button
                  type="button"
                  onClick={() => setActionTab("script")}
                  className={`focus-ink min-h-[40px] cursor-pointer rounded-full text-[13px] font-medium transition-colors ${
                    actionTab === "script"
                      ? "bg-[#0f1e2e] text-white"
                      : "text-[#526476] hover:text-[#0f1e2e]"
                  }`}
                >
                  Skrip Balas
                </button>
                <button
                  type="button"
                  onClick={() => setActionTab("emergency")}
                  className={`focus-ink inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-full text-[13px] font-medium transition-colors ${
                    actionTab === "emergency"
                      ? "bg-[#d92d20] text-white"
                      : "text-[#d92d20] hover:bg-[#d92d20]/8"
                  }`}
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  <span>Darurat 5 Mnt</span>
                </button>
              </div>

              {/* TAB A: SKRIP BALASAN SOPAN */}
              {actionTab === "script" ? (
                <div className="mt-4 rounded-[20px] border border-[#0f1e2e]/8 bg-white p-4">
                  <p className="text-[12px] font-medium text-[#526476]">
                    Balasan sopan untuk menguji keaslian pengirim:
                  </p>
                  <p className="mt-2 text-[13.5px] leading-[1.6] text-[#0f1e2e]">
                    &ldquo;
                    {analysis.suggestedAction.verificationScript ??
                      "Halo, mohon maaf saya hanya melanjutkan transaksi melalui kanal atau rekening bersama resmi."}
                    &rdquo;
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      copyToClipboard(
                        analysis.suggestedAction.verificationScript ?? "",
                        "script",
                      )
                    }
                    className="focus-ink mt-3 inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full border border-[#0f1e2e]/14 bg-[#f5f7f9] px-4 text-[12.5px] font-medium text-[#0f1e2e] transition-colors hover:bg-[#e7eff2]"
                  >
                    {copiedScript ? (
                      <>
                        <ClipboardCheck className="h-3.5 w-3.5 text-[#15803d]" />
                        <span>Skrip Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Salin Skrip</span>
                      </>
                    )}
                  </button>
                </div>
              ) : (
                /* TAB B: PROTOKOL DARURAT 5 MENIT PER BANK / E-WALLET + IASC OJK */
                <div className="mt-4 rounded-[20px] border border-[#d92d20]/20 bg-white p-4">
                  <div className="flex flex-wrap gap-1.5">
                    {BANK_EMERGENCY_GUIDES.map((bank) => (
                      <button
                        key={bank.id}
                        type="button"
                        onClick={() => setSelectedBank(bank.id)}
                        className={`focus-ink min-h-[34px] cursor-pointer rounded-full border px-3 text-[12px] font-medium transition-colors ${
                          selectedBank === bank.id
                            ? "border-[#d92d20] bg-[#d92d20] text-white"
                            : "border-[#0f1e2e]/12 bg-[#f5f7f9] text-[#334658] hover:border-[#d92d20]/40"
                        }`}
                      >
                        {bank.id}
                      </button>
                    ))}
                  </div>

                  <div className="mt-3 rounded-[14px] bg-[#d92d20]/[0.06] p-3">
                    <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#b42318]">
                      <PhoneCall className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {activeBankGuide.name}: {activeBankGuide.hotline}
                      </span>
                    </div>
                    <p className="mt-1 text-[12px] text-[#526476]">
                      Rujukan lintas bank:{" "}
                      <strong className="font-medium text-[#0f1e2e]">
                        IASC OJK (iasc.ojk.go.id / 157)
                      </strong>
                    </p>
                  </div>

                  <ul className="mt-3 space-y-2">
                    {activeBankGuide.steps.map((step, i) => {
                      const key = `${activeBankGuide.id}-${i}`;
                      const checked = Boolean(checkedSteps[key]);
                      return (
                        <li key={key}>
                          <label className="flex cursor-pointer items-start gap-2.5 text-[12.5px] leading-[1.5] text-[#0f1e2e]">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) =>
                                setCheckedSteps((prev) => ({
                                  ...prev,
                                  [key]: e.target.checked,
                                }))
                              }
                              className="mt-1 h-4 w-4 shrink-0 accent-[#15803d]"
                            />
                            <span className={checked ? "text-[#526476] line-through" : ""}>
                              {step}
                            </span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#0f1e2e]/8 pt-3">
                    <button
                      type="button"
                      onClick={handleRecordEmergency}
                      className="focus-ink inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full bg-[#d92d20] px-4 text-[12.5px] font-medium text-white hover:bg-[#b42318]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Catat Aktivasi Darurat</span>
                    </button>
                    {emergencyRecordedAt && (
                      <span className="font-mono text-[11px] text-[#15803d]">
                        Tercatat pukul {emergencyRecordedAt}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* HITL REPORTING & MARK SAFE SECTION */}
              <div className="mt-5 border-t border-[#0f1e2e]/10 pt-5">
                {reportState.status === "reported" ? (
                  /* Post-Approval State: Webhook OK + Copy-Ready Official Report Draft */
                  <div className="space-y-3.5">
                    <div className="rounded-[18px] border border-[#15803d]/25 bg-[#15803d]/[0.07] p-4">
                      <div className="flex items-start gap-2.5">
                        <Webhook className="mt-0.5 h-4 w-4 shrink-0 text-[#15803d]" />
                        <div>
                          <p className="text-[13.5px] font-semibold text-[#15803d]">
                            Laporan Masuk Antrean Moderasi · Webhook OK
                          </p>
                          <p className="mt-0.5 text-[12px] leading-[1.5] text-[#334658]">
                            Ref <code className="font-mono font-medium">{reportState.reportCode}</code>{" "}
                            dikirim ke antrean{" "}
                            <Link href="/moderation" className="font-medium underline">
                              /moderation
                            </Link>{" "}
                            dan notifikasi Discord/Telegram bebas-PII terkirim ({reportState.webhookTime}).
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Official Report Draft (Ready to Copy for IASC OJK / Bank) */}
                    <div className="rounded-[18px] border border-[#0f1e2e]/10 bg-white p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12.5px] font-semibold text-[#0f1e2e]">
                          Draf Laporan Resmi Siap Salin (IASC OJK / Bank)
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            copyToClipboard(reportState.draft ?? "", "draft")
                          }
                          className="focus-ink inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full bg-[#0f1e2e] px-3.5 text-[12px] font-medium text-white hover:bg-[#1a2e44]"
                        >
                          {copiedDraft ? (
                            <>
                              <ClipboardCheck className="h-3.5 w-3.5 text-[#4ade80]" />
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
                      <pre className="mt-2.5 max-h-[160px] overflow-auto whitespace-pre-wrap rounded-[12px] bg-[#f5f7f9] p-3 font-mono text-[11px] leading-[1.55] text-[#334658]">
                        {reportState.draft}
                      </pre>
                    </div>
                  </div>
                ) : reportState.status === "marked_safe" ? (
                  <div className="flex items-center justify-between gap-3 rounded-[18px] border border-[#0f1e2e]/12 bg-white p-4">
                    <div className="flex items-center gap-2.5 text-[13px] text-[#0f1e2e]">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803d]" />
                      <span>
                        Ditandai aman (<em>false positive</em>). Tidak masuk antrean moderasi.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setReportState({ status: "idle" })}
                      className="cursor-pointer text-[12px] font-medium text-[#526476] underline hover:text-[#0f1e2e]"
                    >
                      Urungkan
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <label htmlFor="moderator-note" className="block text-[12.5px] font-medium text-[#334658]">
                      Catatan privat untuk moderator (opsional, tidak dipublikasikan)
                    </label>
                    <input
                      id="moderator-note"
                      type="text"
                      value={privateNote}
                      onChange={(e) => setPrivateNote(e.target.value)}
                      placeholder="Misal: Penjual minta DP 50% lewat WA lalu memblokir..."
                      className="focus-ink min-h-[42px] w-full rounded-[14px] border border-[#0f1e2e]/12 bg-white px-3.5 text-[13px] text-[#0f1e2e] placeholder:text-[#8696a6]"
                    />

                    {screenshotFile && (
                      <label className="flex cursor-pointer items-start gap-2 text-[12px] text-[#526476]">
                        <input
                          type="checkbox"
                          checked={optInScreenshot}
                          onChange={(e) => setOptInScreenshot(e.target.checked)}
                          className="mt-0.5 h-4 w-4 accent-[#0f1e2e]"
                        />
                        <span>
                          Sertakan screenshot ({screenshotFile.name}) ke storage privat moderator saja (opt-in)
                        </span>
                      </label>
                    )}

                    {/* Inline 1-Click Demo Login Prompt if Guest tries to report */}
                    {needLoginPrompt && demoRole === "guest" && (
                      <div className="rounded-[16px] border border-[#0f1e2e]/14 bg-white p-3.5">
                        <p className="text-[12.5px] leading-[1.5] text-[#0f1e2e]">
                          Melapor ke moderator memerlukan akun agar tidak disalahgunakan.
                          Aktifkan akun sandbox 1-klik:
                        </p>
                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={onQuickDemoUser}
                            className="focus-ink inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full bg-[#15803d] px-4 text-[12.5px] font-medium text-white hover:bg-[#166534]"
                          >
                            <UserCheck className="h-3.5 w-3.5" />
                            <span>Aktifkan Demo User 1-Klik</span>
                          </button>
                          <Link
                            href="/login"
                            className="inline-flex min-h-[38px] items-center rounded-full border border-[#0f1e2e]/15 px-3.5 text-[12.5px] font-medium text-[#0f1e2e] hover:bg-[#f5f7f9]"
                          >
                            Halaman Login →
                          </Link>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
                      <button
                        type="button"
                        onClick={handleReportClick}
                        disabled={analysis.needsClarification}
                        className="focus-ink inline-flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0f1e2e] px-5 text-[13.5px] font-medium text-white shadow-[0_10px_24px_-10px_rgba(15,30,46,0.45)] transition-all hover:bg-[#1a2e44] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <ShieldAlert className="h-4 w-4" />
                        <span>Laporkan ke Moderator</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleMarkSafeClick}
                        className="focus-ink inline-flex min-h-[46px] cursor-pointer items-center justify-center rounded-full border border-[#0f1e2e]/16 bg-white px-5 text-[13.5px] font-medium text-[#0f1e2e] transition-colors hover:bg-[#f5f7f9]"
                      >
                        Tandai Aman
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
