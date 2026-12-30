"use client";

import { Loader2 } from "lucide-react";
import type { ToolTraceItem } from "@/lib/agent/types";
import type { WorkbenchAnalysis } from "@/lib/trustcheck-types";

export interface AgentTracePanelProps {
  analysis: WorkbenchAnalysis;
  isStreaming: boolean;
  visibleTraceCount: number;
}

type TimelineStatus = ToolTraceItem["status"] | "pending";

interface TimelineEntry {
  key: string;
  tool: string;
  label: string;
  status: TimelineStatus;
  durationMs?: number;
  summary: string;
}

const FALLBACK_TOOL_LABELS: Record<string, string> = {
  deterministic_extractor: "Ekstrak indikator, masking & HMAC-SHA256",
  probe_url_and_domain: "Inspeksi struktur domain & tautan",
  probe_url_live: "Inspeksi live URL, redirect & allowlist resmi",
  analyze_channel_mismatch: "Deteksi kontradiksi saluran & social engineering",
  match_scam_patterns: "Cocokkan dengan basis pola modus",
  check_duplicate_reports: "Cek riwayat hash HMAC di arsip laporan",
  search_similar_reports: "Cocokkan hash HMAC di arsip laporan",
  vision_evidence_extract: "Ekstrak teks & indikator visual screenshot",
  gemini_forensic_reasoner: "Sintesis forensik AI & Risk Floor",
  agent_forensic_synthesis: "Sintesis forensik AI Agent & Risk Floor",
  adaptive_clarification_gate: "Gerbang klarifikasi adaptif",
  request_user_clarification: "Tahan skor & minta klarifikasi konteks",
  request_clarification: "Tahan skor & minta klarifikasi konteks",
  compose_assessment_and_actions: "Susun skor risiko & panduan aksi",
};

function getEngineLabel(analysis: WorkbenchAnalysis): string {
  if (analysis.analysisMode === "fallback_deterministic") {
    return "Fallback Deterministik";
  }
  if (analysis.analysisMode === "demo_cached") {
    return "Cache Demo";
  }
  return "SSE · AI Agent";
}

function getStatusVisuals(status: TimelineStatus): {
  indexClass: string;
  markerClass: string;
  titleClass: string;
  timingClass: string;
  summaryClass: string;
} {
  switch (status) {
    case "skipped":
      return {
        indexClass: "text-[#64748B]",
        markerClass: "bg-[#475569]",
        titleClass: "text-[#64748B]",
        timingClass: "text-[#64748B]",
        summaryClass: "text-[#64748B]",
      };
    case "waiting_human":
      return {
        indexClass: "text-[#FBBF24]",
        markerClass: "bg-[#FBBF24]",
        titleClass: "text-white",
        timingClass: "text-[#FBBF24]",
        summaryClass: "text-[#FDE68A]/90",
      };
    case "failed":
      return {
        indexClass: "text-[#F87171]",
        markerClass: "bg-[#F87171]",
        titleClass: "text-white",
        timingClass: "text-[#F87171]",
        summaryClass: "text-[#CBD5E1]",
      };
    case "pending":
      return {
        indexClass: "text-[#64748B]",
        markerClass: "bg-[#334155]",
        titleClass: "text-[#94A3B8]",
        timingClass: "text-[#64748B]",
        summaryClass: "text-[#64748B]",
      };
    case "running":
    case "completed":
    default:
      return {
        indexClass: "text-[#60A5FA]",
        markerClass: "bg-[#60A5FA]",
        titleClass: "text-white",
        timingClass: status === "running" ? "text-[#60A5FA]" : "text-[#94A3B8]",
        summaryClass: "text-[#94A3B8]",
      };
  }
}

function formatStepStatus(entry: TimelineEntry): string {
  switch (entry.status) {
    case "skipped":
      return "dilewati";
    case "waiting_human":
      return "tunggu user";
    case "running":
      return "jalan...";
    case "pending":
      return "antre";
    case "failed":
      return typeof entry.durationMs === "number" && entry.durationMs > 0
        ? `${entry.durationMs} ms · fallback`
        : "fallback";
    case "completed":
    default:
      return `${entry.durationMs ?? 0} ms`;
  }
}

export function AgentTracePanel({
  analysis,
  isStreaming,
  visibleTraceCount,
}: AgentTracePanelProps) {
  const visibleTraces: ToolTraceItem[] = isStreaming
    ? analysis.toolTrace.slice(0, visibleTraceCount)
    : analysis.toolTrace;

  const planByTool = new Map(
    analysis.agentPlan.map((step) => [step.tool, step]),
  );

  const entries: TimelineEntry[] = visibleTraces.map((trace, idx) => {
    const planStep = planByTool.get(trace.tool);
    return {
      key: `${trace.tool}-${idx}`,
      tool: trace.tool,
      label:
        planStep?.label ??
        FALLBACK_TOOL_LABELS[trace.tool] ??
        trace.tool.replace(/_/g, " "),
      status: trace.status,
      durationMs: trace.durationMs,
      summary: trace.summary,
    };
  });

  if (isStreaming) {
    const seenTools = new Set(visibleTraces.map((trace) => trace.tool));
    for (const planStep of analysis.agentPlan) {
      if (!seenTools.has(planStep.tool)) {
        entries.push({
          key: `plan-${planStep.id}-${planStep.tool}`,
          tool: planStep.tool,
          label: planStep.label,
          status: "pending",
          summary: planStep.reason,
        });
      }
    }
  }

  const totalSteps = Math.max(
    analysis.agentPlan.length,
    entries.length,
    visibleTraces.length,
  );
  const currentStep = isStreaming
    ? Math.min(Math.max(totalSteps, 1), Math.max(visibleTraces.length, 1))
    : entries.length;

  const totalDurationMs = visibleTraces.reduce(
    (sum, item) => sum + (item.durationMs ?? 0),
    0,
  );

  const executedCount = visibleTraces.filter(
    (item) => item.status === "completed" || item.status === "waiting_human",
  ).length;
  const skippedCount = visibleTraces.filter(
    (item) => item.status === "skipped",
  ).length;

  const engineLabel = getEngineLabel(analysis);

  return (
    <aside
      aria-label="Jejak eksekusi AI Agent"
      className="flex h-full flex-col rounded-[18px] border border-[#0F172A] bg-[#0F172A] p-6 text-white"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/12 pb-4">
        <div className="min-w-0">
          <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.10em] text-[#94A3B8]">
            JEJAK EKSEKUSI AGEN
          </h3>
          <div className="mt-2 inline-flex items-center rounded-[5px] border border-white/12 bg-white/[0.06] px-2 py-0.5 font-mono text-[10.5px] font-medium text-[#CBD5E1]">
            {engineLabel}
          </div>
        </div>

        <div className="shrink-0 text-right">
          {isStreaming ? (
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#60A5FA] tabular">
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              <span>
                LANGKAH {currentStep}/{Math.max(totalSteps, 1)}
              </span>
            </span>
          ) : (
            <span className="font-mono text-[11.5px] font-medium text-[#94A3B8] tabular">
              {totalDurationMs} ms
            </span>
          )}
        </div>
      </div>

      {/* Concise agentReasoning paragraph */}
      <p className="mt-4 text-[13.5px] leading-relaxed text-[#CBD5E1]">
        {analysis.agentReasoning}
      </p>

      {/* Vertical 1px solid rgba(255,255,255,0.12) timeline */}
      <div className="mt-5 flex-1">
        {entries.length > 0 ? (
          <ol className="relative space-y-4 border-l border-white/12 pl-5">
            {entries.map((entry, idx) => {
              const stepNum = String(idx + 1).padStart(2, "0");
              const isSkipped = entry.status === "skipped";
              const visuals = getStatusVisuals(entry.status);

              return (
                <li key={entry.key} className="relative">
                  {/* Structural timeline node anchored to the 1px vertical line */}
                  <span
                    aria-hidden="true"
                    className={`absolute -left-[23px] top-[6px] h-[5px] w-[5px] rounded-[1px] ${visuals.markerClass}`}
                  />

                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex min-w-0 items-baseline gap-2">
                      <span
                        className={`shrink-0 font-mono text-[11px] font-semibold tabular ${visuals.indexClass}`}
                      >
                        {stepNum}
                      </span>
                      <span
                        className={`text-[13px] font-semibold leading-snug ${visuals.titleClass}`}
                      >
                        {entry.label}
                      </span>
                    </div>

                    <span
                      className={`shrink-0 font-mono text-[11px] tabular ${visuals.timingClass}`}
                    >
                      {formatStepStatus(entry)}
                    </span>
                  </div>

                  <p
                    className={`mt-0.5 font-mono text-[11px] ${
                      isSkipped
                        ? "text-[#94A3B8] line-through opacity-45"
                        : entry.status === "pending"
                          ? "text-[#64748B]"
                          : "text-[#93C5FD]/85"
                    }`}
                  >
                    {entry.tool}()
                  </p>

                  <p
                    className={`mt-1 text-[12px] leading-[1.45] ${visuals.summaryClass}`}
                  >
                    {entry.summary}
                  </p>
                </li>
              );
            })}
          </ol>
        ) : (
          <div className="border-l border-white/12 pl-5">
            <p className="font-mono text-[11.5px] text-[#94A3B8]">
              {isStreaming
                ? "01 · Menyusun rencana rute tool adaptif..."
                : "Menunggu sesi pemeriksaan aktif."}
            </p>
          </div>
        )}
      </div>

      {/* Subtle forensic telemetry footer */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/12 pt-3.5 font-mono text-[10.5px] text-[#64748B] tabular">
        <span>
          {isStreaming
            ? "STREAMING SSE AKTIF"
            : `${executedCount} dieksekusi${skippedCount > 0 ? ` · ${skippedCount} dilewati` : ""}`}
        </span>
        <span>RUTE TOOL ADAPTIF</span>
      </div>
    </aside>
  );
}
