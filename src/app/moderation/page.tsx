"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  GitMerge,
  Loader2,
  RotateCcw,
  UserCheck,
  XCircle,
} from "lucide-react";
import { useAppSession } from "@/components/AppSessionProvider";
import { CATEGORY_LABELS } from "@/lib/trustcheck-types";
import type { ScamCategory, ToolTraceItem } from "@/lib/agent/types";
import { TrustCheckFooter } from "@/components/TrustCheckFooter";

interface ModerationReportRow {
  id: string;
  input_type: string;
  masked_identifier: string;
  summary_excerpt: string;
  public_summary: string;
  user_note: string | null;
  category: ScamCategory;
  risk_score: number;
  indicators: string[];
  agent_reasoning: string;
  tool_trace: ToolTraceItem[];
  status:
    | "pending_review"
    | "published_indication"
    | "merged_duplicate"
    | "dismissed";
  similar_count: number;
  webhook_dispatched: boolean;
  is_demo: boolean;
  created_at: string;
}

const STATUS_TABS = [
  { id: "pending_review", label: "Pending Review" },
  { id: "published_indication", label: "Published" },
  { id: "merged_duplicate", label: "Merged Duplicate" },
  { id: "dismissed", label: "Dismissed" },
] as const;

export default function ModerationPage() {
  const session = useAppSession();
  const [statusFilter, setStatusFilter] = useState<string>("pending_review");
  const [items, setItems] = useState<ModerationReportRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isModerator = session.demoRole === "demo_moderator";

  const loadQueue = useCallback(async () => {
    if (!isModerator) return;
    try {
      const qs = new URLSearchParams({
        mode: "moderation",
        status: statusFilter,
        demoRole: session.demoRole,
      });
      const res = await fetch(`/api/reports?${qs.toString()}`);
      const data = (await res.json()) as {
        ok?: boolean;
        items?: ModerationReportRow[];
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Gagal memuat antrean moderasi.");
      }
      setError(null);
      setItems(data.items ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat antrean.");
    } finally {
      setLoading(false);
    }
  }, [isModerator, statusFilter, session.demoRole]);

  useEffect(() => {
    if (!isModerator) return;
    let active = true;
    const qs = new URLSearchParams({
      mode: "moderation",
      status: statusFilter,
      demoRole: session.demoRole,
    });
    fetch(`/api/reports?${qs.toString()}`)
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        if (!ok || !data.ok) {
          setError(data.error || "Gagal memuat antrean moderasi.");
        } else {
          setError(null);
          setItems(data.items ?? []);
        }
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Gagal memuat antrean.");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isModerator, statusFilter, session.demoRole]);

  async function handleReview(
    reportId: string,
    decision:
      | "approve_publish"
      | "merge_duplicate"
      | "dismiss_false_positive",
  ) {
    setBusyId(reportId);
    setFeedback(null);
    setError(null);
    try {
      const res = await fetch(`/api/reports/${reportId}/review`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          demoRole: session.demoRole,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        status?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Gagal memperbarui status laporan.");
      }
      setFeedback(`Laporan diperbarui menjadi ${data.status}.`);
      await loadQueue();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memproses review.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleResetDemo() {
    setResetting(true);
    setFeedback(null);
    setError(null);
    try {
      const res = await fetch("/api/demo/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demoRole: session.demoRole }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Gagal mereset sandbox demo.");
      }
      setFeedback("Sandbox demo berhasil dikembalikan ke 5 kasus awal.");
      setStatusFilter("pending_review");
      await loadQueue();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal reset demo.");
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F9FC] text-[#0F172A]">
      <main className="flex-1 pb-16 pt-28 sm:pb-20 sm:pt-32">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-6 border-b border-[#E2E8F0] pb-8 lg:flex-row lg:items-end">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="inline-block h-[2px] w-5 rounded-full bg-[#2554D7]" />
                <span className="text-[13px] font-semibold text-[#2554D7]">
                  Human-in-the-Loop Lapis 2
                </span>
              </div>
              <h1 className="mt-3 font-heading text-[32px] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#0F172A] sm:text-[42px]">
                Antrean Moderasi Laporan
              </h1>
              <p className="mt-2.5 max-w-[60ch] text-[15px] leading-[1.6] text-[#334155]">
                Demo Moderator hanya mengakses data sandbox (
                <code className="font-mono text-[13px]">is_demo = true</code>)
                untuk menguji persetujuan, penggabungan duplikat, dan penolakan.
              </p>
            </div>

            {isModerator && (
              <button
                type="button"
                onClick={handleResetDemo}
                disabled={resetting}
                className="focus-ink inline-flex min-h-[44px] cursor-pointer items-center gap-2 self-start rounded-full border border-[#0F172A]/16 bg-white px-5 text-[13px] font-semibold text-[#0F172A] hover:bg-[#EEF2F7] disabled:opacity-50"
              >
                {resetting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RotateCcw className="h-4 w-4" />
                )}
                <span>Reset Data Demo</span>
              </button>
            )}
          </div>

          {!isModerator ? (
            <div className="mt-10 rounded-[24px] border border-[#0F172A]/12 bg-white p-8 shadow-[0_16px_36px_-24px_rgba(15,23,42,0.16)] sm:p-10">
              <h2 className="font-heading text-[24px] font-extrabold text-[#0F172A]">
                Akses Terbatas untuk Moderator
              </h2>
              <p className="mt-2 max-w-[56ch] text-[15px] leading-relaxed text-[#334155]">
                Halaman ini hanya terbuka bagi akun Moderator atau Demo
                Moderator. Aktifkan akun Demo Moderator 1-klik di bawah untuk
                menguji alur tinjauan di sandbox demo.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => session.selectRole("demo_moderator")}
                  className="focus-ink inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-full bg-[#0F172A] px-6 text-[13.5px] font-semibold text-white hover:bg-[#1E293B]"
                >
                  <UserCheck className="h-4 w-4" />
                  <span>Masuk 1-Klik Demo Moderator</span>
                </button>
                <Link
                  href="/login"
                  className="focus-ink inline-flex min-h-[46px] items-center rounded-full bg-[#EEF2F7] px-5 text-[13.5px] font-semibold text-[#0F172A] hover:bg-[#E2E8F0]"
                >
                  Halaman Login
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="mt-8 flex flex-wrap gap-2">
                {STATUS_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`min-h-[40px] cursor-pointer rounded-full px-4 text-[13px] font-semibold transition-colors ${
                      statusFilter === tab.id
                        ? "bg-[#0F172A] text-white"
                        : "bg-white text-[#64748B] border border-[#0F172A]/10 hover:text-[#0F172A]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {feedback && (
                <div className="mt-5 rounded-[16px] border border-[#0F766E]/25 bg-[#F0FDFA] px-4 py-3 text-[13.5px] font-medium text-[#0F766E]">
                  {feedback}
                </div>
              )}
              {error && (
                <div className="mt-5 rounded-[16px] border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[13.5px] font-medium text-[#991B1B]">
                  {error}
                </div>
              )}

              <div className="mt-6 space-y-5">
                {loading ? (
                  <div className="h-48 animate-pulse rounded-[20px] border border-[#E2E8F0] bg-white" />
                ) : items.length === 0 ? (
                  <div className="rounded-[20px] border border-[#0F172A]/10 bg-white p-10 text-center">
                    <p className="font-heading text-[18px] font-bold text-[#0F172A]">
                      Tidak ada laporan di tab {statusFilter}.
                    </p>
                  </div>
                ) : (
                  items.map((row) => (
                    <article
                      key={row.id}
                      className="rounded-[22px] border border-[#0F172A]/10 bg-white p-6 shadow-[0_14px_34px_-24px_rgba(15,23,42,0.14)]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-[#C81E1E] px-3 py-1 text-[11.5px] font-bold text-white">
                            Skor {row.risk_score}/100
                          </span>
                          <span className="rounded-full bg-[#EEF2F7] px-3 py-1 text-[12px] font-semibold text-[#0F172A]">
                            {CATEGORY_LABELS[row.category] ?? row.category}
                          </span>
                          <span className="font-mono text-[12.5px] font-semibold text-[#0F172A]">
                            {row.masked_identifier}
                          </span>
                        </div>
                        <span className="text-[12px] font-medium text-[#64748B]">
                          {new Date(row.created_at).toLocaleString("id-ID")}
                        </span>
                      </div>

                      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
                        <div className="space-y-2 lg:col-span-7">
                          <p className="text-[14.5px] font-medium leading-[1.6] text-[#0F172A]">
                            {row.public_summary}
                          </p>
                          <p className="text-[13.5px] text-[#475569]">
                            {row.summary_excerpt}
                          </p>
                          {row.user_note && (
                            <p className="rounded-[12px] bg-[#EEF3FD] px-3.5 py-2.5 text-[13px] text-[#1E3A8A]">
                              <span className="font-semibold">
                                Catatan Pelapor:
                              </span>{" "}
                              {row.user_note}
                            </p>
                          )}
                        </div>

                        <div className="rounded-[14px] bg-[#0F172A] p-4 text-white lg:col-span-5">
                          <p className="text-[11.5px] font-semibold text-[#93C5FD]">
                            Jejak AI Agent ({row.tool_trace?.length ?? 0} langkah)
                          </p>
                          <p className="mt-1.5 text-[12.5px] leading-relaxed text-white/80">
                            {row.agent_reasoning}
                          </p>
                        </div>
                      </div>

                      {row.status === "pending_review" && (
                        <div className="mt-5 flex flex-wrap gap-2.5 border-t border-[#E2E8F0] pt-4">
                          <button
                            type="button"
                            disabled={busyId === row.id}
                            onClick={() =>
                              void handleReview(row.id, "approve_publish")
                            }
                            className="focus-ink inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full bg-[#0F766E] px-5 text-[13px] font-semibold text-white hover:bg-[#0D9488] disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            <span>Approve &amp; Terbitkan</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyId === row.id}
                            onClick={() =>
                              void handleReview(row.id, "merge_duplicate")
                            }
                            className="focus-ink inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full bg-[#2554D7] px-5 text-[13px] font-semibold text-white hover:bg-[#1D44B8] disabled:opacity-50"
                          >
                            <GitMerge className="h-4 w-4" />
                            <span>Gabung Duplikat</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyId === row.id}
                            onClick={() =>
                              void handleReview(
                                row.id,
                                "dismiss_false_positive",
                              )
                            }
                            className="focus-ink inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full bg-[#EEF2F7] px-5 text-[13px] font-semibold text-[#C81E1E] hover:bg-[#FEE2E2] disabled:opacity-50"
                          >
                            <XCircle className="h-4 w-4" />
                            <span>Tolak / False Positive</span>
                          </button>
                        </div>
                      )}
                    </article>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </main>

      <TrustCheckFooter />
    </div>
  );
}
