"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Loader2,
  Paperclip,
  RotateCcw,
  UserCheck,
} from "lucide-react";
import type {
  DemoRole,
  ReportState,
  WorkbenchAnalysis,
} from "@/lib/trustcheck-types";

export interface HitlDecisionPanelProps {
  analysis: WorkbenchAnalysis;
  isStreaming: boolean;
  demoRole: DemoRole;
  screenshotFile: File | null;
  reportState: ReportState;
  isSubmittingReport: boolean;
  reportError: string | null;
  onQuickDemoUser: () => void;
  onSubmitReport: (
    privateNote: string,
    optInScreenshot: boolean,
  ) => Promise<boolean>;
  onMarkSafe: () => Promise<void>;
  onUndoMarkSafe: () => void;
}

interface SessionDraftState {
  sessionId: string;
  note: string;
  optInScreenshot: boolean;
  loginGateTriggered: boolean;
}

async function copyTextSafe(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand("copy");
      document.body.removeChild(textarea);
      return copied;
    } catch {
      return false;
    }
  }
}

export function HitlDecisionPanel({
  analysis,
  isStreaming,
  demoRole,
  screenshotFile,
  reportState,
  isSubmittingReport,
  reportError,
  onQuickDemoUser,
  onSubmitReport,
  onMarkSafe,
  onUndoMarkSafe,
}: HitlDecisionPanelProps) {
  const [draftState, setDraftState] = useState<SessionDraftState>({
    sessionId: analysis.id,
    note: "",
    optInScreenshot: false,
    loginGateTriggered: false,
  });
  const [isMarkingSafe, setIsMarkingSafe] = useState(false);
  const [copiedDraft, setCopiedDraft] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const isSameSession = draftState.sessionId === analysis.id;
  const privateNote = isSameSession ? draftState.note : "";
  const optInScreenshot = isSameSession ? draftState.optInScreenshot : false;
  const loginGateTriggered = isSameSession
    ? draftState.loginGateTriggered
    : false;
  const showGuestGate = loginGateTriggered && demoRole === "guest";

  const isReportDisabled =
    analysis.needsClarification || isStreaming || isSubmittingReport;
  const isMarkSafeDisabled =
    isStreaming || isSubmittingReport || isMarkingSafe;

  const updateDraft = (patch: Partial<Omit<SessionDraftState, "sessionId">>) => {
    setDraftState({
      sessionId: analysis.id,
      note: patch.note ?? privateNote,
      optInScreenshot: patch.optInScreenshot ?? optInScreenshot,
      loginGateTriggered: patch.loginGateTriggered ?? loginGateTriggered,
    });
  };

  const handleReportClick = async () => {
    if (isReportDisabled) return;

    if (demoRole === "guest") {
      updateDraft({ loginGateTriggered: true });
      return;
    }

    const ok = await onSubmitReport(privateNote, optInScreenshot);
    if (ok) {
      setDraftState({
        sessionId: analysis.id,
        note: "",
        optInScreenshot: false,
        loginGateTriggered: false,
      });
    }
  };

  const handleMarkSafeClick = async () => {
    if (isMarkSafeDisabled) return;
    updateDraft({ loginGateTriggered: false });
    setIsMarkingSafe(true);
    try {
      await onMarkSafe();
    } finally {
      setIsMarkingSafe(false);
    }
  };

  const officialDraft =
    reportState.draft?.trim() ||
    analysis.officialReportDraft?.trim() ||
    [
      `[DRAF LAPORAN INDIKASI — ${reportState.reportCode ?? "TRUSTCHECK"}]`,
      `Target Tersamar: ${analysis.maskedIdentifier}`,
      `Ringkasan: ${analysis.publicSummary}`,
      "Catatan: Draf ini siap dilampirkan ke kanal resmi bank terkait atau IASC OJK (iasc.ojk.go.id / 157).",
    ].join("\n");

  const handleCopyDraft = async () => {
    const ok = await copyTextSafe(officialDraft);
    if (!ok) return;
    setCopiedDraft(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedDraft(false), 2000);
  };

  const isWebhookDelivered = reportState.webhookDispatched === true;

  return (
    <div className="flex h-full flex-col justify-between rounded-[18px] border border-[#0F172A]/12 bg-white p-6 text-[#0F172A]">
      <div>
        {/* Header */}
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-block h-[1.5px] w-4 shrink-0 bg-[#2554D7]"
          />
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.10em] text-[#2554D7]">
            HUMAN-IN-THE-LOOP · KEPUTUSAN DI KAMU
          </p>
        </div>

        <h3 className="mt-2.5 font-heading text-[22px] font-extrabold leading-[1.15] tracking-[-0.025em] text-[#0F172A] sm:text-[24px]">
          Kirim ke antrean moderasi?
        </h3>

        <p className="mt-1.5 text-[13.5px] leading-[1.55] text-[#64748B]">
          TrustCheck tidak mengirim laporan otomatis. Tinjau indikasi di atas,
          lalu putuskan apakah bukti diteruskan ke moderator atau ditandai aman.
        </p>

        {/* State 1: Reported */}
        {reportState.status === "reported" && (
          <div className="mt-5 space-y-4">
            <div className="rounded-[14px] border border-[#0F172A]/10 bg-[#F7F9FC] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center rounded-[6px] px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-white ${
                    isWebhookDelivered ? "bg-[#0F766E]" : "bg-[#2554D7]"
                  }`}
                >
                  {isWebhookDelivered
                    ? "Webhook terkirim"
                    : "Masuk Antrean Moderasi"}
                </span>

                {reportState.webhookTime && (
                  <span className="font-mono text-[11.5px] text-[#64748B] tabular">
                    {reportState.webhookTime}
                  </span>
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3 text-[12.5px]">
                <div className="text-[#334155]">
                  <span>Ref </span>
                  <code className="font-mono font-semibold text-[#0F172A]">
                    {reportState.reportCode ?? "—"}
                  </code>
                </div>

                <Link
                  href="/moderation"
                  className="focus-ink inline-flex items-center gap-1 font-semibold text-[#2554D7] hover:text-[#1D44B8] hover:underline"
                >
                  <span>Buka /moderation</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {/* Official Report Draft */}
            <div className="rounded-[14px] border border-[#0F172A]/10 bg-[#F7F9FC] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.07em] text-[#0F172A]">
                  Draf Laporan Resmi (IASC OJK / Bank)
                </span>
                <button
                  type="button"
                  onClick={handleCopyDraft}
                  className="focus-ink inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-full bg-[#0F172A] px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#1E293B]"
                >
                  {copiedDraft ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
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

              <pre className="mt-3 max-h-[168px] overflow-auto whitespace-pre-wrap rounded-[10px] border border-[#0F172A]/8 bg-white p-3 font-mono text-[11.5px] leading-[1.6] text-[#334155]">
                {officialDraft}
              </pre>
            </div>
          </div>
        )}

        {/* State 2: Marked Safe */}
        {reportState.status === "marked_safe" && (
          <div className="mt-5 rounded-[14px] border border-[#0F172A]/10 bg-[#F7F9FC] p-4 sm:p-5">
            <span className="inline-flex items-center rounded-[6px] bg-[#0F766E] px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-white">
              FALSE POSITIVE
            </span>

            <p className="mt-3 text-[14.5px] font-semibold text-[#0F172A]">
              Sesi ditandai aman (false positive)
            </p>
            <p className="mt-1 text-[13px] leading-[1.55] text-[#64748B]">
              Bukti ini tidak diteruskan ke antrean moderasi publik. Keputusan
              tetap tercatat sebagai umpan balik untuk evaluasi kualitas deteksi.
            </p>

            <div className="mt-4 border-t border-[#E2E8F0] pt-3.5">
              <button
                type="button"
                onClick={onUndoMarkSafe}
                className="focus-ink inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-[#0F172A]/18 bg-white px-4 text-[12.5px] font-semibold text-[#0F172A] transition-colors hover:bg-[#EEF2F7]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Batalkan</span>
              </button>
            </div>
          </div>
        )}

        {/* State 3: Idle Decision Form */}
        {reportState.status === "idle" && (
          <div className="mt-5 space-y-3.5">
            <div>
              <label
                htmlFor="hitl-private-note"
                className="mb-1.5 block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#64748B]"
              >
                Catatan privat moderator (opsional)
              </label>
              <input
                id="hitl-private-note"
                type="text"
                value={privateNote}
                onChange={(e) => updateDraft({ note: e.target.value })}
                disabled={isStreaming || isSubmittingReport}
                placeholder="Misal: kronologi transfer atau konteks chat tambahan..."
                className="focus-ink min-h-[44px] w-full rounded-[12px] border border-[#0F172A]/14 bg-[#F7F9FC] px-3.5 text-[13.5px] text-[#0F172A] placeholder:text-[#64748B] transition-colors focus:border-[#2554D7] focus:bg-white disabled:opacity-60"
              />
            </div>

            {screenshotFile && (
              <label className="flex cursor-pointer items-start gap-2.5 rounded-[12px] border border-[#0F172A]/10 bg-[#F7F9FC] px-3.5 py-2.5 text-[12.5px] leading-[1.5] text-[#334155]">
                <input
                  type="checkbox"
                  checked={optInScreenshot}
                  onChange={(e) =>
                    updateDraft({ optInScreenshot: e.target.checked })
                  }
                  disabled={isStreaming || isSubmittingReport}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#2554D7]"
                />
                <span>
                  <span className="inline-flex items-center gap-1 font-medium text-[#0F172A]">
                    <Paperclip className="h-3.5 w-3.5 text-[#64748B]" />
                    <span>Sertakan screenshot ({screenshotFile.name})</span>
                  </span>{" "}
                  ke penyimpanan privat moderator saja — tidak ditampilkan pada
                  arsip publik.
                </span>
              </label>
            )}

            {showGuestGate && (
              <div className="rounded-[14px] border border-[#0F172A]/10 bg-[#EEF2F7] p-4">
                <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[#2554D7]">
                  AKSES PELAPOR DIPERLUKAN
                </p>
                <p className="mt-1 text-[13px] leading-[1.5] text-[#334155]">
                  Pengiriman laporan memerlukan akun aktif untuk mencegah spam
                  moderasi. Aktifkan sesi demo 1-klik atau masuk dengan akunmu.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={onQuickDemoUser}
                    className="focus-ink inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full bg-[#0F172A] px-4 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#1E293B]"
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    <span>Masuk Demo User</span>
                  </button>
                  <Link
                    href="/login"
                    className="focus-ink inline-flex min-h-[38px] items-center gap-1 rounded-full border border-[#0F172A]/16 bg-white px-4 text-[12.5px] font-semibold text-[#0F172A] transition-colors hover:bg-[#F7F9FC]"
                  >
                    <span>Login / Daftar</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )}

            {reportError && (
              <p
                role="alert"
                className="rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[12.5px] font-medium leading-[1.5] text-[#C81E1E]"
              >
                {reportError}
              </p>
            )}

            {analysis.needsClarification && !isStreaming && (
              <p className="font-mono text-[11.5px] leading-[1.5] text-[#64748B]">
                Lengkapi klarifikasi di atas sebelum mengirim ke antrean
                moderasi.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Bottom Action Footer (Idle only) */}
      {reportState.status === "idle" && (
        <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-[#E2E8F0] pt-4">
          <button
            type="button"
            onClick={handleReportClick}
            disabled={isReportDisabled}
            className="focus-ink inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-[#2554D7] px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#1D44B8] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isSubmittingReport ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Mengirim...</span>
              </>
            ) : (
              <>
                <span>Laporkan ke Moderator</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleMarkSafeClick}
            disabled={isMarkSafeDisabled}
            className="focus-ink inline-flex min-h-[44px] cursor-pointer items-center rounded-full border border-[#0F172A]/18 bg-white px-5 text-[13.5px] font-semibold text-[#0F172A] transition-colors hover:bg-[#EEF2F7] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isMarkingSafe ? "Menyimpan..." : "Tandai Aman"}
          </button>
        </div>
      )}
    </div>
  );
}
