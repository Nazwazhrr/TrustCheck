"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ClipboardCheck,
  Copy,
  Eye,
  EyeOff,
  ImagePlus,
  Loader2,
  Lock,
  PenLine,
  PhoneCall,
  Send,
  ShieldAlert,
  Trash2,
  UserCheck,
  Webhook,
  X,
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
  composerOpen: boolean;
  onComposerOpenChange: (open: boolean) => void;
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

type InspectorTab = "decision" | "agent" | "emergency";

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
  composerOpen,
  onComposerOpenChange,
}: ForensicWorkbenchProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("decision");
  const [revealEnvelope, setRevealEnvelope] = useState(false);
  const [expandedFindingId, setExpandedFindingId] = useState<string | null>(
    analysis.indicatorDetails[0]?.id ?? null,
  );
  const [activeSegmentNote, setActiveSegmentNote] = useState<string | null>(null);
  const [clarificationReply, setClarificationReply] = useState("");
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

  // Reset per-session transient state cleanly
  useEffect(() => {
    setExpandedFindingId(analysis.indicatorDetails[0]?.id ?? null);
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

  // Show live agent trace automatically whenever streaming starts
  useEffect(() => {
    if (isStreaming) {
      setInspectorTab("agent");
    }
  }, [isStreaming]);

  // Switch directly to emergency tab if user ticks "Sudah terlanjur klik/transfer"
  useEffect(() => {
    if (emergencyChecked) {
      setInspectorTab("emergency");
    }
  }, [emergencyChecked]);

  // Clear inline login prompt once user signs in as demo user
  useEffect(() => {
    if (demoRole !== "guest" && needLoginPrompt) {
      setNeedLoginPrompt(false);
    }
  }, [demoRole, needLoginPrompt]);

  const activeTabMeta =
    INPUT_TABS.find((t) => t.id === inputType) ?? INPUT_TABS[0];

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

  const verdictTone = (() => {
    if (analysis.needsClarification || analysis.riskScore === null) {
      return {
        label: "Perlu Klarifikasi",
        dot: "bg-[#1d4ed8]",
        text: "text-[#1d4ed8]",
      };
    }
    if (analysis.riskLevel === "high") {
      return {
        label: "Indikasi Tinggi",
        dot: "bg-[#d92d20]",
        text: "text-[#d92d20]",
      };
    }
    if (analysis.riskLevel === "medium") {
      return {
        label: "Waspada",
        dot: "bg-[#d97706]",
        text: "text-[#b45309]",
      };
    }
    return {
      label: "Indikasi Rendah",
      dot: "bg-[#15803d]",
      text: "text-[#15803d]",
    };
  })();

  const spectrumPercent =
    analysis.riskScore !== null
      ? Math.max(3, Math.min(97, analysis.riskScore))
      : null;

  const isDarkInspector = inspectorTab === "agent";

  return (
    <section
      id="meja-forensik"
      aria-label="Lembar Forensik TrustCheck"
      className="relative z-10 scroll-mt-[72px] rounded-t-[40px] bg-white pb-24 pt-10 shadow-[0_-24px_60px_-30px_rgba(15,30,46,0.14)] sm:pt-14"
    >
      <div className="mx-auto max-w-[1220px] px-5 sm:px-8">
        {/* TOP QUIET EDITORIAL CONTROL BAR (Replaces bulky duplicate input form!) */}
        <div className="flex flex-col justify-between gap-4 border-b border-[#0f1e2e]/10 pb-5 md:flex-row md:items-center">
          {/* Numbered Editorial Case Switcher (01..04) */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {DEMO_PRESETS.map((preset, index) => {
              const active = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectPreset(preset)}
                  className={`focus-ink group relative inline-flex min-h-[40px] cursor-pointer items-center gap-2 py-1 text-[13.5px] transition-colors ${
                    active
                      ? "font-medium text-[#0f1e2e]"
                      : "text-[#526476] hover:text-[#0f1e2e]"
                  }`}
                >
                  <span
                    className={`font-mono text-[11px] tabular ${
                      active ? "text-[#0f1e2e]" : "text-[#8b9bab]"
                    }`}
                  >
                    0{index + 1}
                  </span>
                  <span>{preset.chipLabel}</span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[2px] h-[2px] bg-[#0f1e2e] md:-bottom-[21px]"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Right Quiet Action: Toggle Full Evidence Composer (4 tabs + screenshot + emergency) */}
          <div className="flex items-center gap-2.5">
            {screenshotFile && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f5f7f9] px-3 py-1.5 font-mono text-[11px] text-[#0f1e2e]">
                <Lock className="h-3 w-3 text-[#526476]" />
                <span className="max-w-[120px] truncate">{screenshotFile.name}</span>
              </span>
            )}
            <button
              type="button"
              onClick={() => onComposerOpenChange(!composerOpen)}
              aria-expanded={composerOpen}
              className={`focus-ink inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full border px-4 text-[13px] font-medium transition-all ${
                composerOpen
                  ? "border-[#0f1e2e] bg-[#0f1e2e] text-white"
                  : "border-[#0f1e2e]/14 bg-white text-[#0f1e2e] hover:border-[#0f1e2e]/30 hover:bg-[#f7f9fb]"
              }`}
            >
              {composerOpen ? (
                <>
                  <X className="h-3.5 w-3.5" />
                  <span>Tutup Editor Bukti</span>
                </>
              ) : (
                <>
                  <PenLine className="h-3.5 w-3.5" />
                  <span>Ubah Bukti / Screenshot</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* COLLAPSIBLE EVIDENCE COMPOSER (Clean, spacious, on-demand — zero default clutter!) */}
        {composerOpen && (
          <div className="mt-7 rounded-[28px] border border-[#0f1e2e]/10 bg-[#f7f9fb] p-5 sm:p-7">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div
                role="tablist"
                aria-label="Mode input bukti"
                className="grid grid-cols-2 gap-1.5 sm:inline-flex sm:flex-wrap"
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
                      className={`focus-ink min-h-[42px] cursor-pointer rounded-full px-4 text-[13px] font-medium transition-all ${
                        active
                          ? "bg-[#0f1e2e] text-white"
                          : "border border-[#0f1e2e]/10 bg-white text-[#526476] hover:text-[#0f1e2e]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <span className="font-mono text-[11px] text-[#526476]">
                Data sintetis/fiktif · Privasi HMAC-SHA256
              </span>
            </div>

            <textarea
              id="evidence-textarea"
              rows={3}
              value={inputText}
              onChange={(e) => onInputTextChange(e.target.value)}
              placeholder={activeTabMeta.placeholder}
              className="focus-ink mt-4 w-full resize-y rounded-[20px] border border-[#0f1e2e]/10 bg-white px-4 py-3.5 text-[14.5px] leading-[1.6] text-[#0f1e2e] placeholder:text-[#7c8d9e]"
            />

            {/* Screenshot Drop Zone */}
            {inputType === "screenshot" && !screenshotFile && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="focus-ink mt-3 flex w-full cursor-pointer items-center justify-center gap-3 rounded-[20px] border border-dashed border-[#0f1e2e]/20 bg-white px-4 py-5 text-left transition-colors hover:border-[#0f1e2e]/40"
              >
                <ImagePlus className="h-5 w-5 text-[#0f1e2e]" />
                <span className="text-[13.5px] text-[#0f1e2e]">
                  Pilih screenshot chat / transfer{" "}
                  <span className="text-[#526476]">(JPG, PNG, WEBP · maks 3 MB)</span>
                </span>
              </button>
            )}

            {screenshotError && (
              <p className="mt-2.5 flex items-center gap-1.5 text-[12.5px] font-medium text-[#d92d20]">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{screenshotError}</span>
              </p>
            )}

            {/* Blurred Screenshot Envelope */}
            {screenshotFile && screenshotUrl && (
              <div className="mt-3 flex flex-col gap-3 rounded-[20px] border border-[#0f1e2e]/10 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3.5">
                  <div className="relative h-14 w-18 shrink-0 overflow-hidden rounded-[12px] border border-[#0f1e2e]/10 bg-[#f5f7f9]">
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
                        <Lock className="h-3.5 w-3.5" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-medium text-[#0f1e2e]">
                      {screenshotFile.name}
                    </p>
                    <p className="font-mono text-[11px] text-[#526476] tabular">
                      {(screenshotFile.size / 1024).toFixed(0)} KB ·{" "}
                      {revealEnvelope ? "Amplop terbuka" : "Amplop diburkan"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setRevealEnvelope((v) => !v)}
                    className="focus-ink inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-[#0f1e2e]/12 px-3.5 text-[12px] font-medium text-[#0f1e2e] hover:bg-[#f5f7f9]"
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
                    aria-label="Hapus gambar screenshot"
                    className="focus-ink inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-full border border-[#d92d20]/20 px-3 text-[12px] font-medium text-[#d92d20] hover:bg-[#d92d20]/8"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Hapus</span>
                  </button>
                </div>
              </div>
            )}

            <div className="mt-4 flex flex-col justify-between gap-3 pt-1 md:flex-row md:items-center">
              <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-2.5 text-[13px] text-[#334658] select-none">
                <input
                  type="checkbox"
                  checked={emergencyChecked}
                  onChange={(e) => onEmergencyCheckedChange(e.target.checked)}
                  className="h-4 w-4 accent-[#d92d20]"
                />
                <span>
                  Sudah terlanjur klik / transfer{" "}
                  <span className="font-medium text-[#d92d20]">(Buka Darurat 5 Mnt)</span>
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
                  className="focus-ink inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-[#0f1e2e]/14 bg-white px-4 text-[13px] font-medium text-[#0f1e2e] hover:bg-[#f0f4f7]"
                >
                  <ImagePlus className="h-4 w-4 text-[#526476]" />
                  <span>Lampiran Gambar</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onRunCheck();
                    onComposerOpenChange(false);
                  }}
                  disabled={isStreaming}
                  className="focus-ink inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-[#0f1e2e] px-6 text-[13.5px] font-medium text-white hover:bg-[#1a2e44] disabled:opacity-65"
                >
                  {isStreaming ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Membedah...</span>
                    </>
                  ) : (
                    <>
                      <span>Bedah Sekarang</span>
                      <ArrowUpRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MAIN EDITORIAL FORENSIC SPREAD — Wide Breathing Room, ZERO Nested Box Soup! */}
        <div className="mt-10 grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-14">
          {/* LEFT 7 COLS: OPEN EDITORIAL DOSSIER (Feather Atlas × Orrell Watch Repair Rhythm) */}
          <div className="lg:col-span-7">
            {/* 01 · Verdict Header */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px]">
              <span className={`inline-flex items-center gap-1.5 font-medium ${verdictTone.text}`}>
                <span className={`h-2 w-2 rounded-full ${verdictTone.dot}`} />
                {verdictTone.label}
              </span>
              <span className="text-[#0f1e2e]/20">/</span>
              <span className="font-medium text-[#0f1e2e]">
                {CATEGORY_LABELS[analysis.category]}
              </span>
              {analysis.riskFloorApplied && (
                <>
                  <span className="text-[#0f1e2e]/20">/</span>
                  <span
                    title={analysis.riskFloorReason}
                    className="font-mono text-[11px] text-[#d92d20]"
                  >
                    Risk Floor ≥75
                  </span>
                </>
              )}
              {analysis.analysisMode === "fallback_deterministic" && (
                <>
                  <span className="text-[#0f1e2e]/20">/</span>
                  <span className="font-mono text-[11px] text-[#b45309]">
                    Fallback Deterministik
                  </span>
                </>
              )}
            </div>

            {/* Sculpted Editorial Score + 1-Line Verdict */}
            <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex items-baseline gap-2">
                {analysis.riskScore !== null ? (
                  <>
                    <span className="font-sans text-[clamp(56px,6.2vw,76px)] font-light leading-[0.88] tracking-[-0.05em] text-[#0f1e2e] tabular">
                      {analysis.riskScore}
                    </span>
                    <span className="font-mono text-[14px] text-[#7c8d9e]">/100</span>
                  </>
                ) : (
                  <span className="font-sans text-[clamp(34px,4vw,46px)] font-medium leading-[1.02] tracking-[-0.035em] text-[#0f1e2e]">
                    Skor ditahan.
                  </span>
                )}
              </div>

              <p className="max-w-[360px] text-[15px] leading-[1.58] text-[#334658] sm:text-right">
                {analysis.publicSummary}
              </p>
            </div>

            {/* Razor-Thin Calibrated 4px Spectrum Line */}
            <div className="mt-7">
              <div className="relative h-[5px] w-full rounded-full bg-[#edf1f4]">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: spectrumPercent !== null ? `${spectrumPercent}%` : "0%",
                    background:
                      "linear-gradient(90deg, #15803d 0%, #d97706 52%, #d92d20 100%)",
                    transition: "width 650ms cubic-bezier(0.16, 1, 0.3, 1)",
                  }}
                />
                {spectrumPercent !== null && (
                  <span
                    aria-hidden="true"
                    style={{
                      left: `${spectrumPercent}%`,
                      transition: "left 650ms cubic-bezier(0.16, 1, 0.3, 1)",
                    }}
                    className="absolute top-1/2 h-[14px] w-[14px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[2.5px] border-white bg-[#0f1e2e] shadow-[0_2px_8px_rgba(15,30,46,0.35)]"
                  />
                )}
              </div>
              <div className="mt-2 flex items-center justify-between font-mono text-[10.5px] tracking-[0.02em] text-[#7c8d9e]">
                <span>0 · RENDAH</span>
                <span>40 · WASPADA</span>
                <span>75+ · TINGGI</span>
              </div>
            </div>

            {/* Feather-Atlas Style Key Traits (Clean Hairline Rows — ZERO Boxes!) */}
            <dl className="mt-9 divide-y divide-[#0f1e2e]/8 border-y border-[#0f1e2e]/10 text-[13.5px]">
              <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:items-center">
                <dt className="text-[#526476]">Target tersamar</dt>
                <dd className="font-mono text-[12.5px] text-[#0f1e2e]">
                  {analysis.maskedIdentifier}
                </dd>
              </div>
              <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:items-center">
                <dt className="text-[#526476]">Kecocokan arsip publik</dt>
                <dd>
                  <Link
                    href="/reports"
                    className="inline-flex items-center gap-1 font-medium text-[#0f1e2e] transition-opacity hover:opacity-70"
                  >
                    <span>
                      {analysis.similarCount} laporan serupa
                      {analysis.duplicateCandidate
                        ? ` · ${analysis.duplicateCandidate}`
                        : ""}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#526476]" />
                  </Link>
                </dd>
              </div>
              <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:items-center">
                <dt className="text-[#526476]">Batasan penilaian</dt>
                <dd className="text-[#526476]">
                  Indikasi risiko awal — bukan bukti atau vonis hukum
                </dd>
              </div>
            </dl>

            {/* ADAPTIVE CLARIFICATION BLOCK (Only shown when evidence is insufficient) */}
            {analysis.needsClarification && (
              <div className="mt-9 border-l-2 border-[#1d4ed8] pl-5 sm:pl-6">
                <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#1d4ed8]">
                  Klarifikasi Adaptif AI · risk_score: null
                </p>
                <h3 className="mt-1.5 text-[22px] font-medium leading-[1.2] tracking-[-0.025em] text-[#0f1e2e]">
                  Agen butuh sedikit konteks sebelum menilai.
                </h3>
                <ol className="mt-3.5 list-decimal space-y-2 pl-5 text-[14px] leading-[1.55] text-[#334658]">
                  {analysis.clarificationQuestions.map((q, idx) => (
                    <li key={idx}>{q}</li>
                  ))}
                </ol>
                <form
                  onSubmit={handleClarifySubmit}
                  className="mt-5 flex flex-col gap-2.5 sm:flex-row"
                >
                  <input
                    type="text"
                    value={clarificationReply}
                    onChange={(e) => setClarificationReply(e.target.value)}
                    placeholder="Contoh: Dia mengaku kurir paket lalu kirim file .apk..."
                    className="focus-ink min-h-[44px] flex-1 rounded-full border border-[#0f1e2e]/16 bg-[#f8fafb] px-4 text-[13.5px] text-[#0f1e2e] placeholder:text-[#7c8d9e]"
                  />
                  <button
                    type="submit"
                    disabled={!clarificationReply.trim() || isStreaming}
                    className="focus-ink inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#1d4ed8] px-5 text-[13.5px] font-medium text-white hover:bg-[#1e40af] disabled:opacity-45"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Lanjutkan Analisis</span>
                  </button>
                </form>
              </div>
            )}

            {/* 02 · EDITORIAL MANUSCRIPT ANATOMY (Human Highlighter Look, NO Cramped Gray Box!) */}
            <div className="mt-10">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#526476]">
                  Anatomi Bukti Pesan
                </h3>
                <span className="text-[11.5px] text-[#7c8d9e]">
                  Klik sorotan untuk membaca catatan forensik
                </span>
              </div>

              <blockquote className="mt-4 border-l-2 border-[#0f1e2e]/15 pl-5 text-[15.5px] leading-[1.85] text-[#0f1e2e] sm:pl-6 sm:text-[16px]">
                {analysis.annotatedSegments.map((seg, idx) => {
                  if (seg.type === "defanged_url") {
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveSegmentNote(seg.note ?? null)}
                        className="mx-0.5 inline cursor-pointer rounded bg-[#d92d20]/10 px-1.5 py-0.5 font-mono text-[13.5px] text-[#b42318] underline decoration-[#d92d20]/40 underline-offset-4 transition-colors hover:bg-[#d92d20]/18"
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
                        className="mx-0.5 inline cursor-pointer rounded bg-[#fef0c7] px-1.5 py-0.5 text-left text-[#7c2d12] transition-colors hover:bg-[#fde68a]"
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
                        className="mx-0.5 inline-flex cursor-pointer items-center gap-1.5 rounded bg-[#f1f5f8] px-2 py-0.5 text-[13.5px] text-[#64748b]"
                      >
                        <span className="line-through">{seg.text}</span>
                        <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-[#0f1e2e] no-underline">
                          [DIISOLASI]
                        </span>
                      </button>
                    );
                  }
                  return <span key={idx}>{seg.text}</span>;
                })}
              </blockquote>

              {activeSegmentNote && (
                <div className="mt-3.5 flex items-center justify-between gap-3 rounded-full bg-[#f5f7f9] px-4 py-2 text-[12.5px] text-[#0f1e2e]">
                  <span>{activeSegmentNote}</span>
                  <button
                    type="button"
                    onClick={() => setActiveSegmentNote(null)}
                    className="cursor-pointer font-mono text-[11px] text-[#526476] hover:text-[#0f1e2e]"
                  >
                    Tutup
                  </button>
                </div>
              )}
            </div>

            {/* 03 · CLEAN HAIRLINE ACCORDION OF DETECTED SIGNALS (Replaces pill wall + separate box) */}
            <div className="mt-10">
              <h3 className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#526476]">
                Temuan Indikator ({analysis.indicatorDetails.length})
              </h3>
              <div className="mt-3 divide-y divide-[#0f1e2e]/8 border-t border-[#0f1e2e]/10">
                {analysis.indicatorDetails.map((ind) => {
                  const open = expandedFindingId === ind.id;
                  const dotColor =
                    ind.severity === "critical"
                      ? "bg-[#d92d20]"
                      : ind.severity === "warning"
                        ? "bg-[#d97706]"
                        : "bg-[#1d4ed8]";
                  return (
                    <div key={ind.id}>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedFindingId(open ? null : ind.id)
                        }
                        aria-expanded={open}
                        className="focus-ink flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-4 py-3 text-left transition-colors hover:text-[#0f1e2e]"
                      >
                        <span className="flex items-center gap-3">
                          <span className={`h-2 w-2 shrink-0 rounded-full ${dotColor}`} />
                          <span className="text-[14.5px] font-medium text-[#0f1e2e]">
                            {ind.label}
                          </span>
                        </span>
                        <span className="flex items-center gap-2.5">
                          <span className="hidden font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#7c8d9e] sm:inline">
                            {ind.severity === "critical"
                              ? "Kritis"
                              : ind.severity === "warning"
                                ? "Waspada"
                                : "Konteks"}
                          </span>
                          <ChevronDown
                            className={`h-4 w-4 text-[#526476] transition-transform duration-200 ${
                              open ? "rotate-180" : ""
                            }`}
                          />
                        </span>
                      </button>
                      {open && (
                        <p className="pb-4 pl-5 text-[13.5px] leading-[1.65] text-[#526476]">
                          {ind.detail}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT 5 COLS: ONE SERENE, FOCUSED INSPECTOR PANEL (3 Clean Modes — Zero Vertical Overload!) */}
          <aside className="lg:sticky lg:top-[96px] lg:col-span-5">
            <div
              className={`rounded-[30px] border p-6 transition-colors duration-150 sm:p-7 ${
                isDarkInspector
                  ? "border-white/10 bg-[#0f1e2e] text-white shadow-[0_28px_60px_-24px_rgba(15,30,46,0.45)]"
                  : "border-[#0f1e2e]/10 bg-[#f8fafb] text-[#0f1e2e] shadow-[0_20px_50px_-28px_rgba(15,30,46,0.14)]"
              }`}
            >
              {/* 3-Mode Studio Switcher */}
              <div
                role="tablist"
                aria-label="Panel tindakan & jejak agen"
                className={`grid grid-cols-3 gap-1 rounded-full p-1 ${
                  isDarkInspector
                    ? "bg-white/8"
                    : "border border-[#0f1e2e]/8 bg-white"
                }`}
              >
                <button
                  role="tab"
                  type="button"
                  aria-selected={inspectorTab === "decision"}
                  onClick={() => setInspectorTab("decision")}
                  className={`focus-ink min-h-[40px] cursor-pointer rounded-full text-[12.5px] font-medium transition-all ${
                    inspectorTab === "decision"
                      ? "bg-[#0f1e2e] text-white shadow-sm"
                      : isDarkInspector
                        ? "text-white/70 hover:text-white"
                        : "text-[#526476] hover:text-[#0f1e2e]"
                  }`}
                >
                  Keputusan
                </button>

                <button
                  role="tab"
                  type="button"
                  aria-selected={inspectorTab === "agent"}
                  onClick={() => setInspectorTab("agent")}
                  className={`focus-ink inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-full text-[12.5px] font-medium transition-all ${
                    inspectorTab === "agent"
                      ? "bg-white text-[#0f1e2e] shadow-sm"
                      : "text-[#526476] hover:text-[#0f1e2e]"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isStreaming ? "animate-pulse bg-[#38bdf8]" : "bg-[#15803d]"
                    }`}
                  />
                  <span>Jejak Agen</span>
                </button>

                <button
                  role="tab"
                  type="button"
                  aria-selected={inspectorTab === "emergency"}
                  onClick={() => setInspectorTab("emergency")}
                  className={`focus-ink inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-full text-[12.5px] font-medium transition-all ${
                    inspectorTab === "emergency"
                      ? "bg-[#d92d20] text-white shadow-sm"
                      : isDarkInspector
                        ? "text-white/70 hover:text-white"
                        : "text-[#d92d20] hover:bg-[#d92d20]/6"
                  }`}
                >
                  <span>Darurat 5M</span>
                </button>
              </div>

              {/* VIEW 1: KEPUTUSAN MANUSIA (HITL) — Calm, Uncluttered, Actionable */}
              {inspectorTab === "decision" && (
                <div className="mt-6">
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#526476]">
                    Human-in-the-Loop
                  </p>
                  <h3 className="mt-1 text-[23px] font-medium leading-[1.15] tracking-[-0.03em] text-[#0f1e2e]">
                    Keputusan akhir di kamu.
                  </h3>

                  {/* Skrip Balas Sopan */}
                  <div className="mt-5 border-t border-[#0f1e2e]/8 pt-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] font-medium text-[#526476]">
                        Skrip balasan uji keaslian
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          copyToClipboard(
                            analysis.suggestedAction.verificationScript ?? "",
                            "script",
                          )
                        }
                        className="focus-ink inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-full bg-white px-3 text-[12px] font-medium text-[#0f1e2e] ring-1 ring-[#0f1e2e]/10 transition-colors hover:bg-[#eef2f5]"
                      >
                        {copiedScript ? (
                          <>
                            <ClipboardCheck className="h-3.5 w-3.5 text-[#15803d]" />
                            <span>Tersalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>Salin</span>
                          </>
                        )}
                      </button>
                    </div>
                    <p className="mt-2.5 text-[13.5px] leading-[1.65] text-[#0f1e2e]">
                      &ldquo;
                      {analysis.suggestedAction.verificationScript ??
                        "Halo, mohon maaf saya hanya melanjutkan transaksi lewat rekening bersama atau kanal resmi."}
                      &rdquo;
                    </p>
                  </div>

                  {/* Report / Mark Safe Gate */}
                  <div className="mt-6 border-t border-[#0f1e2e]/8 pt-5">
                    {reportState.status === "reported" ? (
                      <div className="space-y-4">
                        <div className="flex items-start gap-2.5 rounded-[18px] bg-[#15803d]/10 p-4">
                          <Webhook className="mt-0.5 h-4 w-4 shrink-0 text-[#15803d]" />
                          <div>
                            <p className="text-[13.5px] font-semibold text-[#15803d]">
                              Terkirim ke Moderasi · Webhook OK
                            </p>
                            <p className="mt-0.5 text-[12px] leading-[1.5] text-[#334658]">
                              Ref <code className="font-mono font-medium">{reportState.reportCode}</code>{" "}
                              masuk ke{" "}
                              <Link href="/moderation" className="font-medium underline">
                                /moderation
                              </Link>{" "}
                              &amp; notifikasi Discord/Telegram bebas-PII terkirim ({reportState.webhookTime}).
                            </p>
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[12.5px] font-semibold text-[#0f1e2e]">
                              Draf Laporan Resmi (IASC OJK / Bank)
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                copyToClipboard(reportState.draft ?? "", "draft")
                              }
                              className="focus-ink inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-full bg-[#0f1e2e] px-3.5 text-[12px] font-medium text-white hover:bg-[#1a2e44]"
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
                          <pre className="mt-2.5 max-h-[160px] overflow-auto whitespace-pre-wrap rounded-[16px] bg-white p-3.5 font-mono text-[11px] leading-[1.55] text-[#334658] ring-1 ring-[#0f1e2e]/8">
                            {reportState.draft}
                          </pre>
                        </div>
                      </div>
                    ) : reportState.status === "marked_safe" ? (
                      <div className="flex items-center justify-between gap-3 rounded-[18px] bg-white p-4 ring-1 ring-[#0f1e2e]/10">
                        <span className="flex items-center gap-2.5 text-[13px] text-[#0f1e2e]">
                          <span className="h-2 w-2 shrink-0 rounded-full bg-[#15803d]" />
                          Ditandai aman (tidak masuk moderasi).
                        </span>
                        <button
                          type="button"
                          onClick={() => setReportState({ status: "idle" })}
                          className="cursor-pointer text-[12px] font-medium text-[#526476] underline"
                        >
                          Urungkan
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-3.5">
                        <input
                          id="moderator-note"
                          type="text"
                          value={privateNote}
                          onChange={(e) => setPrivateNote(e.target.value)}
                          placeholder="Catatan privat untuk moderator (opsional)..."
                          aria-label="Catatan privat untuk moderator"
                          className="focus-ink min-h-[44px] w-full rounded-full border border-[#0f1e2e]/12 bg-white px-4 text-[13px] text-[#0f1e2e] placeholder:text-[#8696a6]"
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
                              Lampirkan screenshot ({screenshotFile.name}) ke storage privat moderator saja
                            </span>
                          </label>
                        )}

                        {needLoginPrompt && demoRole === "guest" && (
                          <div className="rounded-[18px] bg-white p-4 ring-1 ring-[#0f1e2e]/12">
                            <p className="text-[12.5px] leading-[1.5] text-[#0f1e2e]">
                              Melapor memerlukan akun agar antrean moderasi tetap aman.
                            </p>
                            <div className="mt-3 flex flex-wrap items-center gap-2">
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
                                className="inline-flex min-h-[38px] items-center rounded-full px-3 text-[12.5px] font-medium text-[#526476] hover:text-[#0f1e2e]"
                              >
                                Login →
                              </Link>
                            </div>
                          </div>
                        )}

                        <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
                          <button
                            type="button"
                            onClick={handleReportClick}
                            disabled={analysis.needsClarification}
                            className="focus-ink inline-flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0f1e2e] px-5 text-[13.5px] font-medium text-white transition-all hover:bg-[#1a2e44] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <ShieldAlert className="h-4 w-4" />
                            <span>Laporkan ke Moderator</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setNeedLoginPrompt(false);
                              setReportState({ status: "marked_safe" });
                            }}
                            className="focus-ink inline-flex min-h-[46px] cursor-pointer items-center justify-center rounded-full border border-[#0f1e2e]/14 bg-white px-5 text-[13.5px] font-medium text-[#0f1e2e] transition-colors hover:bg-[#eef2f5]"
                          >
                            Tandai Aman
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* VIEW 2: JEJAK AGEN (Unified Adaptive Plan + Live SSE Execution — Zero Duplication!) */}
              {inspectorTab === "agent" && (
                <div className="mt-6">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-white/50">
                        Live Agentic Routing
                      </p>
                      <h3 className="mt-1 text-[23px] font-medium leading-[1.15] tracking-[-0.03em] text-white">
                        Cara agen membedah.
                      </h3>
                    </div>
                    <span className="rounded-full border border-white/15 bg-white/8 px-2.5 py-1 font-mono text-[10.5px] text-white/75">
                      {analysis.analysisMode === "fallback_deterministic"
                        ? "fallback"
                        : "gemini-2.5-flash"}
                    </span>
                  </div>

                  {/* Unified Architectural Step Log (No cliché neon-green checkmark circles!) */}
                  <ol className="mt-6 divide-y divide-white/[0.08] border-y border-white/[0.08]">
                    {displayedTraces.map((trace, idx) => {
                      const planMatch = analysis.agentPlan.find(
                        (p) => p.tool === trace.tool,
                      );
                      const isSkipped = trace.status === "skipped";
                      const isWaiting = trace.status === "waiting_human";
                      return (
                        <li
                          key={`${trace.tool}-${idx}`}
                          className={`grid grid-cols-[28px_1fr] gap-3 py-3.5 ${
                            isSkipped ? "opacity-45" : ""
                          }`}
                        >
                          <div className="flex flex-col items-start pt-0.5">
                            <span
                              className={`font-mono text-[11px] tabular ${
                                isSkipped
                                  ? "text-white/35 line-through"
                                  : isWaiting
                                    ? "text-[#93c5fd]"
                                    : "text-white/55"
                              }`}
                            >
                              0{idx + 1}
                            </span>
                            <span
                              aria-hidden="true"
                              className={`mt-1.5 h-[5px] w-[5px] ${
                                isSkipped
                                  ? "bg-white/20"
                                  : isWaiting
                                    ? "bg-[#60a5fa]"
                                    : "bg-white/80"
                              }`}
                            />
                          </div>

                          <div className="min-w-0">
                            <div className="flex items-baseline justify-between gap-2">
                              <span
                                className={`truncate font-mono text-[12px] font-medium ${
                                  isSkipped
                                    ? "text-white/55 line-through"
                                    : "text-white"
                                }`}
                              >
                                {trace.tool}
                              </span>
                              <span className="shrink-0 font-mono text-[10.5px] text-white/45 tabular">
                                {isSkipped
                                  ? "dilewati"
                                  : isWaiting
                                    ? "menunggu"
                                    : `${trace.durationMs ?? 0}ms`}
                              </span>
                            </div>
                            {planMatch && (
                              <p className="mt-0.5 text-[12.5px] font-medium text-white/85">
                                {planMatch.label}
                              </p>
                            )}
                            <p className="mt-0.5 text-[12px] leading-[1.5] text-white/55">
                              {trace.summary}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ol>

                  {isStreaming ? (
                    <div className="mt-5 flex items-center gap-2 font-mono text-[11.5px] text-[#7dd3fc]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Menjalankan langkah adaptif berikutnya...</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setInspectorTab("decision")}
                      className="focus-ink mt-6 inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-white px-5 text-[13px] font-medium text-[#0f1e2e] transition-colors hover:bg-[#e7eff2]"
                    >
                      <span>Lanjut ke Keputusan Kamu</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}

              {/* VIEW 3: DARURAT 5 MENIT — Calm Emergency Checklist by Bank / E-Wallet + IASC OJK */}
              {inspectorTab === "emergency" && (
                <div className="mt-6">
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#d92d20]">
                    Protokol Penyelamatan Cepat
                  </p>
                  <h3 className="mt-1 text-[23px] font-medium leading-[1.15] tracking-[-0.03em] text-[#0f1e2e]">
                    Langkah darurat 5 menit.
                  </h3>

                  {/* 5 Channel Pills */}
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {BANK_EMERGENCY_GUIDES.map((bank) => (
                      <button
                        key={bank.id}
                        type="button"
                        onClick={() => setSelectedBank(bank.id)}
                        className={`focus-ink min-h-[36px] cursor-pointer rounded-full px-3.5 text-[12px] font-medium transition-colors ${
                          selectedBank === bank.id
                            ? "bg-[#d92d20] text-white"
                            : "bg-white text-[#334658] ring-1 ring-[#0f1e2e]/10 hover:text-[#d92d20]"
                        }`}
                      >
                        {bank.id}
                      </button>
                    ))}
                  </div>

                  {/* Official Hotline Strip */}
                  <div className="mt-4 rounded-[18px] bg-[#d92d20]/[0.07] p-4">
                    <div className="flex items-start gap-2 text-[13px] font-semibold text-[#b42318]">
                      <PhoneCall className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>
                        {activeBankGuide.name}: {activeBankGuide.hotline}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[12px] text-[#526476]">
                      Koordinasi lintas bank:{" "}
                      <strong className="font-medium text-[#0f1e2e]">
                        IASC OJK (iasc.ojk.go.id / 157)
                      </strong>
                    </p>
                  </div>

                  {/* Checkable Recovery Steps */}
                  <ul className="mt-4 divide-y divide-[#0f1e2e]/8">
                    {activeBankGuide.steps.map((step, i) => {
                      const key = `${activeBankGuide.id}-${i}`;
                      const checked = Boolean(checkedSteps[key]);
                      return (
                        <li key={key} className="py-2.5">
                          <label className="flex cursor-pointer items-start gap-2.5 text-[13px] leading-[1.5] text-[#0f1e2e]">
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
                            <span className={checked ? "text-[#7c8d9e] line-through" : ""}>
                              {step}
                            </span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-2">
                    <button
                      type="button"
                      onClick={handleRecordEmergency}
                      className="focus-ink inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-full bg-[#d92d20] px-5 text-[13px] font-medium text-white hover:bg-[#b42318]"
                    >
                      <span>Catat Aktivasi Darurat</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    {emergencyRecordedAt && (
                      <span className="font-mono text-[11px] text-[#15803d]">
                        Tercatat pukul {emergencyRecordedAt}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
