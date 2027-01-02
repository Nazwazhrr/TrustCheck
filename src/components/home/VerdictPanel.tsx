"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Loader2,
  RotateCcw,
  X,
} from "lucide-react";
import {
  CATEGORY_LABELS,
  type AnnotatedSegment,
  type AnnotatedSegmentType,
  type IndicatorDetail,
  type WorkbenchAnalysis,
} from "@/lib/trustcheck-types";

export interface VerdictMonolithProps {
  analysis: WorkbenchAnalysis;
  isStreaming: boolean;
  onSubmitClarification: (reply: string) => void | Promise<void>;
  onResetCheck?: () => void;
}

export type VerdictPanelProps = VerdictMonolithProps;

export interface EvidenceAnatomyCardProps {
  analysis: WorkbenchAnalysis;
  isStreaming: boolean;
}

interface VerdictVisualMeta {
  topBarClass: string;
  stampBgClass: string;
  stampLabel: string;
  scoreColorClass: string;
  gaugeFillClass: string;
  headline: string;
}

function getVerdictVisualMeta(
  analysis: WorkbenchAnalysis,
  isStreaming: boolean,
): VerdictVisualMeta {
  if (isStreaming) {
    return {
      topBarClass: "bg-[#2554D7]",
      stampBgClass: "bg-[#2554D7]",
      stampLabel: "MEMBEDAH BUKTI...",
      scoreColorClass: "text-[#2554D7]",
      gaugeFillClass: "bg-[#2554D7]",
      headline: "Sedang membedah bukti dan mencocokkan pola modus.",
    };
  }

  if (analysis.needsClarification || analysis.riskLevel === "insufficient_data") {
    return {
      topBarClass: "bg-[#2554D7]",
      stampBgClass: "bg-[#2554D7]",
      stampLabel: "PERLU KLARIFIKASI",
      scoreColorClass: "text-[#2554D7]",
      gaugeFillClass: "bg-[#2554D7]",
      headline: "Butuh sedikit konteks sebelum menetapkan skor risiko.",
    };
  }

  if (analysis.riskLevel === "high") {
    return {
      topBarClass: "bg-[#C81E1E]",
      stampBgClass: "bg-[#C81E1E]",
      stampLabel: "BAHAYA · RISIKO TINGGI",
      scoreColorClass: "text-[#C81E1E]",
      gaugeFillClass: "bg-[#C81E1E]",
      headline: "Tahan transfer — terdeteksi jebakan kuat.",
    };
  }

  if (analysis.riskLevel === "medium") {
    return {
      topBarClass: "bg-[#C2570A]",
      stampBgClass: "bg-[#C2570A]",
      stampLabel: "WASPADA · RISIKO SEDANG",
      scoreColorClass: "text-[#C2570A]",
      gaugeFillClass: "bg-[#C2570A]",
      headline: "Tahan dulu — pastikan keasliannya lewat kanal resmi.",
    };
  }

  return {
    topBarClass: "bg-[#0F766E]",
    stampBgClass: "bg-[#0F766E]",
    stampLabel: "RELATIF AMAN",
    scoreColorClass: "text-[#0F766E]",
    gaugeFillClass: "bg-[#0F766E]",
    headline: "Belum ada sinyal bahaya berat — tetap verifikasi.",
  };
}

export function VerdictMonolith({
  analysis,
  isStreaming,
  onSubmitClarification,
  onResetCheck,
}: VerdictMonolithProps) {
  const [clarifyDraft, setClarifyDraft] = useState<{
    analysisId: string;
    value: string;
  }>({ analysisId: analysis.id, value: "" });

  const clarificationReply =
    clarifyDraft.analysisId === analysis.id ? clarifyDraft.value : "";

  const meta = getVerdictVisualMeta(analysis, isStreaming);
  const hasScore = !isStreaming && analysis.riskScore !== null;
  const targetScore = hasScore ? (analysis.riskScore as number) : null;
  const [animatedScore, setAnimatedScore] = useState<number>(
    targetScore ?? 0,
  );

  useEffect(() => {
    if (targetScore === null) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      const id = window.requestAnimationFrame(() =>
        setAnimatedScore(targetScore),
      );
      return () => window.cancelAnimationFrame(id);
    }

    let frameId = 0;
    const duration = 620;
    const startedAt = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedScore(Math.round(targetScore * eased));
      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [targetScore, analysis.id]);

  const gaugeWidthPercent = hasScore
    ? Math.max(4, Math.min(100, targetScore as number))
    : 0;

  const showClarificationDrawer = !isStreaming && analysis.needsClarification;

  function handleClarifySubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = clarificationReply.trim();
    if (!trimmed || isStreaming) return;
    setClarifyDraft({ analysisId: analysis.id, value: "" });
    void onSubmitClarification(trimmed);
  }

  const categoryText = isStreaming
    ? "Menganalisis..."
    : CATEGORY_LABELS[analysis.category];

  const targetText =
    isStreaming &&
    (!analysis.maskedIdentifier ||
      analysis.maskedIdentifier === "Belum ada target dibedah")
      ? "Menyamarkan target..."
      : analysis.maskedIdentifier;

  const summaryCopy = isStreaming
    ? analysis.agentReasoning ||
      "AI Agent sedang memeriksa struktur tautan, pola rekayasa sosial, dan arsip laporan serupa."
    : analysis.publicSummary || analysis.summaryExcerpt;

  return (
    <article
      aria-live="polite"
      className="anim-reveal overflow-hidden rounded-[20px] border border-[#0F172A]/12 bg-white shadow-[0_16px_36px_-24px_rgba(15,23,42,0.14)]"
    >
      {/* 4px solid semantic top bar */}
      <div
        aria-hidden="true"
        className={`h-[4px] w-full transition-colors duration-300 ${meta.topBarClass}`}
      />

      {/* Main 12-col Verdict Monolith Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT (4 cols): Stamp, Monumental Score, Precision Gauge, Disclaimer */}
        <div className="flex flex-col justify-between border-b border-[#E2E8F0] p-6 sm:p-7 lg:col-span-4 lg:border-b-0 lg:border-r">
          <div>
            <div
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold text-white transition-colors duration-300 ${meta.stampBgClass}`}
            >
              {isStreaming && (
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
              )}
              <span>{meta.stampLabel}</span>
            </div>

            {/* Monumental 56px-60px tabular score */}
            <div className="mt-5 flex items-baseline gap-1.5">
              <span
                className={`font-heading text-[56px] font-extrabold leading-none tracking-[-0.05em] tabular sm:text-[60px] ${meta.scoreColorClass}`}
              >
                {hasScore ? animatedScore : "—"}
              </span>
              <span className="font-heading text-[15px] font-bold text-[#64748B] tabular">
                /100
              </span>
            </div>

            {showClarificationDrawer && (
              <p className="mt-1.5 text-[12px] font-medium text-[#64748B]">
                Skor ditahan · menunggu konteks singkat
              </p>
            )}

            {/* Precision 4px gauge on #E2E8F0 track with 35% & 70% threshold ticks */}
            <div className="mt-5">
              <div
                role="meter"
                aria-label="Skor indikasi risiko"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={hasScore ? (analysis.riskScore as number) : undefined}
                aria-valuetext={
                  hasScore
                    ? `${analysis.riskScore} dari 100 (${meta.stampLabel})`
                    : meta.stampLabel
                }
                className="relative h-[4px] w-full rounded-full bg-[#E2E8F0]"
              >
                <div className="h-full w-full overflow-hidden rounded-full">
                  <div
                    className={`h-full rounded-full ${meta.gaugeFillClass}`}
                    style={{
                      width: `${gaugeWidthPercent}%`,
                      transition: "width 550ms cubic-bezier(0.16, 1, 0.3, 1)",
                    }}
                  />
                </div>
                {/* Threshold tick marker at 35% */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-[3px] left-[35%] h-[10px] w-[1.5px] -translate-x-1/2 bg-[#0F172A]/25"
                />
                {/* Threshold tick marker at 70% */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-[3px] left-[70%] h-[10px] w-[1.5px] -translate-x-1/2 bg-[#0F172A]/25"
                />
              </div>

              <div className="mt-2 flex items-center justify-between text-[11.5px] font-medium text-[#64748B]">
                <span>Aman</span>
                <span>Waspada</span>
                <span>Bahaya</span>
              </div>
            </div>
          </div>

          {/* Mandatory non-legal disclaimer */}
          <p className="mt-6 border-t border-[#E2E8F0] pt-3.5 text-[12px] leading-[1.45] text-[#64748B]">
            Indikasi risiko awal — bukan bukti atau vonis hukum.
          </p>
        </div>

        {/* RIGHT (8 cols): Headline, Public Summary, Hairline Metadata Strip, Mono Tags, Reset */}
        <div className="flex flex-col justify-between p-6 sm:p-7 lg:col-span-8">
          <div>
            {/* Top utility bar: forensic tags + quiet reset button */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[12.5px] font-semibold text-[#64748B]">
                  Ringkasan Forensik
                </span>

                {!isStreaming && analysis.riskFloorApplied && (
                  <span
                    title={
                      analysis.riskFloorReason ??
                      "Objective Risk Floor ≥ 75 aktif."
                    }
                    className="rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-0.5 text-[11px] font-semibold text-[#991B1B]"
                  >
                    Risk Floor ≥75
                  </span>
                )}

                {!isStreaming &&
                  analysis.analysisMode === "fallback_deterministic" && (
                    <span className="rounded-full border border-[#0F172A]/12 bg-[#EEF2F7] px-2.5 py-0.5 text-[11px] font-semibold text-[#334155]">
                      Fallback Deterministik
                    </span>
                  )}

                {!isStreaming && analysis.promptInjectionDetected && (
                  <span className="rounded-full bg-[#0F172A] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    Prompt Injection Diisolasi
                  </span>
                )}

                {!isStreaming && analysis.parentCheckId && (
                  <span className="rounded-full border border-[#2554D7]/25 bg-[#EEF3FD] px-2.5 py-0.5 text-[11px] font-semibold text-[#2554D7]">
                    Lanjutan Klarifikasi
                  </span>
                )}
              </div>

              {onResetCheck && (
                <button
                  type="button"
                  onClick={onResetCheck}
                  className="focus-ink inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-full border border-[#0F172A]/12 bg-white px-3 text-[12px] font-medium text-[#334155] transition-colors hover:border-[#0F172A]/25 hover:bg-[#EEF2F7] hover:text-[#0F172A]"
                >
                  <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Periksa Bukti Lain</span>
                </button>
              )}
            </div>

            {/* Bold actionable h2 headline */}
            <h2 className="mt-3 font-heading text-[24px] font-extrabold leading-[1.14] tracking-[-0.03em] text-[#0F172A] sm:text-[28px]">
              {meta.headline}
            </h2>

            {/* Crisp publicSummary */}
            <p className="mt-2.5 text-[14.5px] leading-[1.6] text-[#334155] sm:text-[15px]">
              {summaryCopy}
            </p>

            {/* Optional Risk Floor explicit reason note */}
            {!isStreaming &&
              analysis.riskFloorApplied &&
              analysis.riskFloorReason && (
                <p className="mt-2.5 font-mono text-[11.5px] leading-[1.5] text-[#991B1B]">
                  {analysis.riskFloorReason}
                </p>
              )}
          </div>

          {/* Hairline Key-Value Metadata Strip */}
          <dl className="mt-6 grid grid-cols-1 divide-y divide-[#E2E8F0] rounded-[12px] border border-[#E2E8F0] bg-[#F7F9FC]/80 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="px-4 py-3">
              <dt className="text-[11.5px] font-semibold text-[#64748B]">
                Kategori
              </dt>
              <dd className="mt-1 text-[13px] font-semibold text-[#0F172A]">
                {categoryText}
              </dd>
            </div>

            <div className="px-4 py-3">
              <dt className="text-[11.5px] font-semibold text-[#64748B]">
                Target Tersamar
              </dt>
              <dd className="mt-1 break-all font-mono text-[12.5px] font-medium text-[#0F172A]">
                {targetText}
              </dd>
            </div>

            <div className="px-4 py-3">
              <dt className="text-[11.5px] font-semibold text-[#64748B]">
                Arsip
              </dt>
              <dd className="mt-1">
                {isStreaming ? (
                  <span className="text-[13px] font-medium text-[#64748B]">
                    Mencocokkan arsip...
                  </span>
                ) : (
                  <Link
                    href={
                      analysis.category && analysis.category !== "unknown"
                        ? `/reports?category=${encodeURIComponent(analysis.category)}`
                        : "/reports"
                    }
                    className="focus-ink inline-flex items-center gap-1 text-[13px] font-semibold text-[#2554D7] underline-offset-4 hover:text-[#1D44B8] hover:underline"
                  >
                    <span className="tabular">
                      {analysis.similarCount} laporan serupa
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </Link>
                )}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Inline Adaptive Clarification Drawer */}
      {showClarificationDrawer && (
        <div className="border-t border-[#E2E8F0] bg-white p-5 sm:px-7 sm:py-6">
          <div className="rounded-[14px] border border-[#2554D7]/25 bg-[#EEF3FD] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[12px] font-bold text-[#2554D7]">
                Klarifikasi Adaptif AI · Skor Ditahan
              </span>
              <span className="text-[12px] text-[#334155]">
                Jawab singkat agar analisis akurat
              </span>
            </div>

            {analysis.clarificationQuestions.length > 0 && (
              <ol className="mt-3.5 space-y-2">
                {analysis.clarificationQuestions.map((question, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-[13.5px] leading-[1.55] text-[#0F172A]"
                  >
                    <span className="mt-0.5 shrink-0 rounded-[4px] bg-[#2554D7]/12 px-1.5 py-0.5 text-[11px] font-bold text-[#2554D7] tabular">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="font-medium">{question}</span>
                  </li>
                ))}
              </ol>
            )}

            <form
              onSubmit={handleClarifySubmit}
              className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center"
            >
              <label htmlFor="tc-clarification-input" className="sr-only">
                Jawaban klarifikasi konteks
              </label>
              <input
                id="tc-clarification-input"
                type="text"
                value={clarificationReply}
                onChange={(e) =>
                  setClarifyDraft({
                    analysisId: analysis.id,
                    value: e.target.value,
                  })
                }
                placeholder="Tulis konteks singkat (misal: mengaku kurir paket, kirim file .apk atau minta DP)..."
                className="focus-ink min-h-[44px] flex-1 rounded-[10px] border border-[#2554D7]/25 bg-white px-4 text-[13.5px] text-[#0F172A] placeholder:text-[#64748B] focus:border-[#2554D7] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!clarificationReply.trim() || isStreaming}
                className="focus-ink inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#2554D7] px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#1D44B8] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <span>Lanjutkan Analisis</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            </form>
          </div>
        </div>
      )}
    </article>
  );
}

export const VerdictPanel = VerdictMonolith;

function getSegmentInspectionMeta(type: AnnotatedSegmentType): {
  tag: string;
  fallbackNote: string;
  tagClass: string;
} {
  switch (type) {
    case "defanged_url":
      return {
        tag: "TAUTAN DI-DEFANG",
        fallbackNote:
          "Tautan dinonaktifkan secara otomatis agar tidak dapat diklik secara tidak sengaja.",
        tagClass: "text-[#991B1B]",
      };
    case "urgency":
      return {
        tag: "TEKANAN WAKTU",
        fallbackNote:
          "Bahasa mendesak sering dipakai pelaku untuk menghalangi verifikasi ulang.",
        tagClass: "text-[#0F172A]",
      };
    case "money_pressure":
      return {
        tag: "DESAKAN TRANSFER",
        fallbackNote:
          "Indikasi tekanan pembayaran langsung atau penghindaran rekening bersama.",
        tagClass: "text-[#0F172A]",
      };
    case "injection":
      return {
        tag: "PROMPT INJECTION DIISOLASI",
        fallbackNote:
          "Instruksi manipulatif dikarantina agar tidak memengaruhi penilaian risiko AI.",
        tagClass: "text-[#0F172A]",
      };
    default:
      return {
        tag: "TEKS BUKTI",
        fallbackNote: "Bagian teks bukti yang dianalisis.",
        tagClass: "text-[#64748B]",
      };
  }
}

function getSeverityMeta(severity: IndicatorDetail["severity"]): {
  tickClass: string;
  labelClass: string;
  label: string;
} {
  if (severity === "critical") {
    return {
      tickClass: "bg-[#C81E1E]",
      labelClass: "text-[#C81E1E]",
      label: "KRITIS",
    };
  }
  if (severity === "warning") {
    return {
      tickClass: "bg-[#C2570A]",
      labelClass: "text-[#C2570A]",
      label: "WASPADA",
    };
  }
  return {
    tickClass: "bg-[#2554D7]",
    labelClass: "text-[#2554D7]",
    label: "INFO",
  };
}

export function EvidenceAnatomyCard({
  analysis,
  isStreaming,
}: EvidenceAnatomyCardProps) {
  const [selectedSegmentState, setSelectedSegmentState] = useState<{
    analysisId: string;
    index: number;
    segment: AnnotatedSegment;
  } | null>(null);

  const [selectedIndicatorState, setSelectedIndicatorState] = useState<{
    analysisId: string;
    id: string;
  } | null>(null);

  const activeSegment =
    selectedSegmentState && selectedSegmentState.analysisId === analysis.id
      ? selectedSegmentState
      : null;

  const resolvedIndicators: IndicatorDetail[] =
    analysis.indicatorDetails.length > 0
      ? analysis.indicatorDetails
      : analysis.indicators.map((label, idx) => ({
          id: `ind-derived-${idx}`,
          label,
          severity:
            analysis.riskLevel === "high"
              ? "critical"
              : analysis.riskLevel === "medium"
                ? "warning"
                : "info",
          detail: analysis.publicSummary || analysis.summaryExcerpt,
        }));

  const activeIndicatorId =
    selectedIndicatorState &&
    selectedIndicatorState.analysisId === analysis.id &&
    resolvedIndicators.some((item) => item.id === selectedIndicatorState.id)
      ? selectedIndicatorState.id
      : (resolvedIndicators[0]?.id ?? null);

  const hasHighlightableSegment = analysis.annotatedSegments.some(
    (seg) => seg.type !== "text",
  );

  return (
    <section
      aria-label="Anatomi bukti pesan dan indikator temuan"
      className="flex h-full flex-col rounded-[18px] border border-[#0F172A]/10 bg-white p-6"
    >
      {/* TOP: Anatomi Bukti Pesan */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[13px] font-bold text-[#0F172A]">
            Anatomi Bukti Pesan
          </h3>
          {hasHighlightableSegment && !isStreaming && (
            <span className="text-[12px] text-[#64748B]">
              Klik sorotan untuk inspeksi
            </span>
          )}
        </div>

        {isStreaming && analysis.annotatedSegments.length === 0 ? (
          <div className="mt-3.5 rounded-[12px] border border-[#E2E8F0] bg-[#F7F9FC] p-4 sm:p-5">
            <div className="space-y-2.5">
              <div className="h-3.5 w-11/12 animate-pulse rounded-[4px] bg-[#E2E8F0]" />
              <div className="h-3.5 w-4/5 animate-pulse rounded-[4px] bg-[#E2E8F0]" />
              <div className="h-3.5 w-3/5 animate-pulse rounded-[4px] bg-[#E2E8F0]" />
            </div>
            <p className="mt-3.5 text-[12px] text-[#64748B]">
              Menormalisasi pesan, men-defang tautan, dan mengisolasi instruksi...
            </p>
          </div>
        ) : analysis.annotatedSegments.length > 0 ? (
          <div className="mt-3.5 rounded-[12px] border border-[#E2E8F0] bg-[#F7F9FC] p-4 sm:p-5">
            <p className="whitespace-pre-wrap break-words text-[14.5px] leading-[1.8] text-[#0F172A]">
              {analysis.annotatedSegments.map((seg, idx) => {
                const isSelected = activeSegment?.index === idx;

                if (seg.type === "defanged_url") {
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        setSelectedSegmentState({
                          analysisId: analysis.id,
                          index: idx,
                          segment: seg,
                        })
                      }
                      className={`focus-ink mx-0.5 inline cursor-pointer break-all rounded-[5px] border border-[#FECACA] bg-[#FEF2F2] px-1.5 py-0.5 font-mono text-[12.5px] font-medium text-[#991B1B] transition-colors hover:bg-[#FEE2E2] ${
                        isSelected ? "ring-2 ring-[#C81E1E]/30" : ""
                      }`}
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
                      onClick={() =>
                        setSelectedSegmentState({
                          analysisId: analysis.id,
                          index: idx,
                          segment: seg,
                        })
                      }
                      className={`focus-ink mx-0.5 inline cursor-pointer border-b-2 px-1 text-left font-medium text-[#0F172A] transition-colors ${
                        isSelected
                          ? "border-[#2554D7] bg-[#EEF3FD]"
                          : "border-[#0F172A]/35 bg-[#EEF2F7]/70 hover:bg-[#E2E8F0]/80"
                      }`}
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
                      onClick={() =>
                        setSelectedSegmentState({
                          analysisId: analysis.id,
                          index: idx,
                          segment: seg,
                        })
                      }
                      className={`focus-ink mx-0.5 inline-flex cursor-pointer flex-wrap items-center gap-1.5 rounded-[4px] px-1 text-left align-baseline transition-colors ${
                        isSelected ? "bg-[#EEF2F7]" : "hover:bg-[#EEF2F7]/70"
                      }`}
                    >
                      <span className="text-[#64748B] line-through">
                        {seg.text}
                      </span>
                      <span className="rounded-[4px] bg-[#0F172A] px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-[0.06em] text-white">
                        DIISOLASI
                      </span>
                    </button>
                  );
                }

                return <span key={idx}>{seg.text}</span>;
              })}
            </p>

            {/* Bottom inspection note */}
            {activeSegment && (
              <div className="mt-4 flex items-start justify-between gap-3 border-t border-[#E2E8F0] pt-3">
                <div className="min-w-0">
                  <p
                    className={`font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] ${
                      getSegmentInspectionMeta(activeSegment.segment.type)
                        .tagClass
                    }`}
                  >
                    {getSegmentInspectionMeta(activeSegment.segment.type).tag}
                  </p>
                  <p className="mt-1 text-[13px] leading-[1.55] text-[#334155]">
                    {activeSegment.segment.note ||
                      getSegmentInspectionMeta(activeSegment.segment.type)
                        .fallbackNote}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedSegmentState(null)}
                  aria-label="Tutup catatan inspeksi"
                  className="focus-ink inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-[6px] text-[#64748B] transition-colors hover:bg-[#E2E8F0] hover:text-[#0F172A]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-3.5 rounded-[12px] border border-[#E2E8F0] bg-[#F7F9FC] p-4">
            <p className="text-[13.5px] leading-[1.6] text-[#334155]">
              Bukti dianalisis dari target tersamar atau lampiran visual tanpa
              transkrip teks tambahan:
            </p>
            <p className="mt-1.5 break-all font-mono text-[12.5px] font-medium text-[#0F172A]">
              {analysis.maskedIdentifier}
            </p>
          </div>
        )}
      </div>

      {/* BOTTOM: Indikator Temuan */}
      <div className="mt-5 flex-1 border-t border-[#E2E8F0] pt-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[13px] font-bold text-[#0F172A]">
            Indikator Temuan
          </h3>
          {!isStreaming && (
            <span className="text-[12px] font-medium text-[#64748B] tabular">
              {resolvedIndicators.length} sinyal
            </span>
          )}
        </div>

        {isStreaming && resolvedIndicators.length === 0 ? (
          <div className="mt-3 space-y-2.5">
            <div className="h-11 animate-pulse rounded-[10px] bg-[#EEF2F7]" />
            <div className="h-11 animate-pulse rounded-[10px] bg-[#EEF2F7]" />
          </div>
        ) : resolvedIndicators.length > 0 ? (
          <ul className="mt-3 divide-y divide-[#E2E8F0] overflow-hidden rounded-[12px] border border-[#E2E8F0]">
            {resolvedIndicators.map((indicator) => {
              const isSelected = activeIndicatorId === indicator.id;
              const sev = getSeverityMeta(indicator.severity);

              return (
                <li
                  key={indicator.id}
                  className={isSelected ? "bg-[#F7F9FC]" : "bg-white"}
                >
                  <button
                    type="button"
                    aria-expanded={isSelected}
                    onClick={() =>
                      setSelectedIndicatorState({
                        analysisId: analysis.id,
                        id: indicator.id,
                      })
                    }
                    className="focus-ink flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-3 text-left transition-colors hover:bg-[#F7F9FC]"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      {/* Crisp 3px x 14px vertical severity tick */}
                      <span
                        aria-hidden="true"
                        className={`h-[14px] w-[3px] shrink-0 rounded-[1px] ${sev.tickClass}`}
                      />
                      <span className="text-[13.5px] font-semibold leading-snug text-[#0F172A]">
                        {indicator.label}
                      </span>
                    </span>

                    <span className="flex shrink-0 items-center gap-2">
                      <span
                        className={`text-[11px] font-semibold ${sev.labelClass}`}
                      >
                        {sev.label}
                      </span>
                      <ChevronDown
                        aria-hidden="true"
                        className={`h-4 w-4 text-[#64748B] transition-transform duration-200 ${
                          isSelected ? "rotate-180 text-[#0F172A]" : ""
                        }`}
                      />
                    </span>
                  </button>

                  {isSelected && (
                    <div className="px-3.5 pb-3.5 pl-[31px] text-[13px] leading-[1.6] text-[#334155]">
                      {indicator.detail}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="mt-3 flex items-start gap-3 rounded-[12px] border border-[#E2E8F0] bg-[#F7F9FC] px-3.5 py-3">
            <span
              aria-hidden="true"
              className="mt-0.5 h-[14px] w-[3px] shrink-0 rounded-[1px] bg-[#2554D7]"
            />
            <p className="text-[13px] leading-[1.55] text-[#334155]">
              Tidak ditemukan indikator bahaya eksplisit pada bukti ini. Tetap
              verifikasi identitas pihak terkait melalui kanal resmi.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
