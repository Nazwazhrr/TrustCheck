"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Clock,
  Copy,
  FileText,
  History,
  Image as ImageIcon,
  Link2,
  Loader2,
  Lock,
  MessageSquareText,
  Phone,
  Plus,
  RefreshCw,
  ShieldAlert,
  UserCheck,
  X,
} from "lucide-react";
import { useAppSession } from "@/components/AppSessionProvider";
import { TrustCheckFooter } from "@/components/TrustCheckFooter";
import { CATEGORY_LABELS } from "@/lib/trustcheck-types";
import type {
  AgentPlanStep,
  InputType,
  RiskLevel,
  ScamCategory,
  ToolTraceItem,
} from "@/lib/agent/types";

type HistoryStatusFilter =
  | "all"
  | "needs_clarification"
  | "submitted_report"
  | "marked_safe"
  | "emergency_triggered";

type SessionStatus =
  | "needs_clarification"
  | "checked"
  | "submitted_report"
  | "marked_safe"
  | "emergency_triggered";

interface StatusCounts {
  all: number;
  needs_clarification: number;
  checked: number;
  submitted_report: number;
  marked_safe: number;
  emergency_triggered: number;
}

interface HistoryItem {
  id: string;
  parent_check_id: string | null;
  input_type: InputType;
  masked_identifier: string;
  summary_excerpt: string;
  public_summary: string;
  category: ScamCategory;
  needs_clarification: boolean;
  clarification_questions: string[];
  risk_score: number | null;
  risk_level: RiskLevel;
  indicators: string[];
  public_indicators: string[];
  agent_plan: AgentPlanStep[];
  agent_reasoning: string;
  tool_trace: ToolTraceItem[];
  suggested_action: Record<string, unknown>;
  analysis_mode: string;
  session_status: SessionStatus;
  is_demo: boolean;
  created_at: string;
  report_id: string | null;
  report_status: string | null;
  official_report_draft: string | null;
  webhook_dispatched: boolean;
  similar_count: number | null;
}

interface HistoryApiResponse {
  ok?: boolean;
  items?: HistoryItem[];
  counts?: StatusCounts;
  total?: number;
  error?: string;
}

const EMPTY_COUNTS: StatusCounts = {
  all: 0,
  needs_clarification: 0,
  checked: 0,
  submitted_report: 0,
  marked_safe: 0,
  emergency_triggered: 0,
};

const STATUS_FILTERS: {
  id: HistoryStatusFilter;
  label: string;
  countKey: keyof StatusCounts;
}[] = [
  { id: "all", label: "Semua", countKey: "all" },
  {
    id: "needs_clarification",
    label: "Perlu Klarifikasi",
    countKey: "needs_clarification",
  },
  { id: "submitted_report", label: "Dilaporkan", countKey: "submitted_report" },
  { id: "marked_safe", label: "Ditandai Aman", countKey: "marked_safe" },
  {
    id: "emergency_triggered",
    label: "Mode Darurat",
    countKey: "emergency_triggered",
  },
];

const STATUS_META: Record<
  SessionStatus,
  { label: string; badgeClass: string }
> = {
  needs_clarification: {
    label: "Perlu Klarifikasi",
    badgeClass: "bg-[#3b66d4]/12 text-[#3b66d4] border-[#3b66d4]/25",
  },
  checked: {
    label: "Selesai Diperiksa",
    badgeClass: "bg-[#e8eef5] text-[#1e293b] border-[#1e293b]/10",
  },
  submitted_report: {
    label: "Dilaporkan",
    badgeClass: "bg-[#1e293b] text-white border-[#1e293b]",
  },
  marked_safe: {
    label: "Ditandai Aman",
    badgeClass: "bg-[#f8fafc] text-[#64748b] border-[#1e293b]/15",
  },
  emergency_triggered: {
    label: "Mode Darurat",
    badgeClass: "bg-[#d92d20]/10 text-[#d92d20] border-[#d92d20]/25",
  },
};

const REPORT_STATUS_LABELS: Record<string, string> = {
  pending_review: "Menunggu Moderasi",
  published_indication: "Terbit di Arsip Publik",
  merged_duplicate: "Digabung sebagai Duplikat",
  dismissed: "Ditolak / False Positive",
};

const INPUT_TYPE_LABELS: Record<InputType, string> = {
  message: "Pesan WA",
  url: "Tautan",
  phone: "Nomor HP",
  bank_account: "Rekening",
  screenshot: "Screenshot",
};

function renderInputIcon(inputType: InputType) {
  switch (inputType) {
    case "url":
      return <Link2 className="h-3.5 w-3.5" />;
    case "phone":
    case "bank_account":
      return <Phone className="h-3.5 w-3.5" />;
    case "screenshot":
      return <ImageIcon className="h-3.5 w-3.5" />;
    default:
      return <MessageSquareText className="h-3.5 w-3.5" />;
  }
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function getScoreBadgeClass(riskLevel: RiskLevel): string {
  switch (riskLevel) {
    case "high":
      return "bg-[#d92d20]/10 text-[#d92d20] border-[#d92d20]/20";
    case "medium":
      return "bg-[#e8eef5] text-[#1e293b] border-[#1e293b]/15";
    case "insufficient_data":
      return "bg-[#3b66d4]/10 text-[#3b66d4] border-[#3b66d4]/25";
    default:
      return "bg-[#f8fafc] text-[#64748b] border-[#1e293b]/10";
  }
}

export function HistoryView() {
  const { effectiveRole, selectRole, authUser } = useAppSession();
  const isGuest = effectiveRole === "guest";
  const isDemo =
    effectiveRole === "demo_user" || effectiveRole === "demo_moderator";

  const [statusFilter, setStatusFilter] = useState<HistoryStatusFilter>("all");
  const [reloadTick, setReloadTick] = useState(0);
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [counts, setCounts] = useState<StatusCounts>(EMPTY_COUNTS);
  const [error, setError] = useState<string | null>(null);
  const [loadedKey, setLoadedKey] = useState<string>("");

  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);

  const [selectedItem, setSelectedItem] = useState<HistoryItem | null>(null);
  const [copiedDraft, setCopiedDraft] = useState(false);

  const requestKey = `${effectiveRole}|${authUser?.id ?? "none"}|${statusFilter}|${reloadTick}`;
  const loading = !isGuest && loadedKey !== requestKey;

  useEffect(() => {
    if (isGuest) return;

    const controller = new AbortController();
    const currentKey = requestKey;
    const params = new URLSearchParams();
    if (statusFilter !== "all") {
      params.set("status", statusFilter);
    }

    fetch(`/api/history${params.toString() ? `?${params.toString()}` : ""}`, {
      method: "GET",
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (res) => {
        const data = (await res.json()) as HistoryApiResponse;
        if (!res.ok || data.error) {
          throw new Error(data.error ?? "Gagal memuat riwayat pemeriksaan.");
        }
        setItems(Array.isArray(data.items) ? data.items : []);
        setCounts(data.counts ?? EMPTY_COUNTS);
        setError(null);
        setLoadedKey(currentKey);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof Error
            ? err.message
            : "Terjadi kendala saat mengambil riwayat pemeriksaan.",
        );
        setLoadedKey(currentKey);
      });

    return () => controller.abort();
  }, [isGuest, requestKey, statusFilter]);

  useEffect(() => {
    if (!selectedItem) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setSelectedItem(null);
        setCopiedDraft(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedItem]);

  const handleDemoUserLogin = useCallback(async () => {
    setDemoError(null);
    setDemoLoading(true);
    try {
      await selectRole("demo_user");
      setReloadTick((t) => t + 1);
    } catch {
      setDemoError(
        "Gagal masuk sebagai Demo User. Silakan coba lagi atau gunakan halaman /login.",
      );
    } finally {
      setDemoLoading(false);
    }
  }, [selectRole]);

  async function handleCopyDraft(draft: string) {
    try {
      await navigator.clipboard.writeText(draft);
      setCopiedDraft(true);
      window.setTimeout(() => setCopiedDraft(false), 2000);
    } catch {
      setCopiedDraft(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f8fafc] text-[#1e293b]">
      <main className="flex-1">
        {/* Header Band (#E8EEF5) */}
        <section className="border-b border-[#1e293b]/10 bg-[#e8eef5]">
          <div className="mx-auto max-w-[1280px] px-5 py-10 sm:px-10 sm:py-14">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div className="max-w-[680px]">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#1e293b]/10 bg-white px-3.5 py-1 text-[12px] font-semibold text-[#1e293b]">
                  <History className="h-3.5 w-3.5 text-[#3b66d4]" />
                  <span>Riwayat Pribadi</span>
                  {isDemo && !isGuest && (
                    <span className="rounded-full bg-[#3b66d4]/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#3b66d4]">
                      Sandbox Demo
                    </span>
                  )}
                </div>
                <h1 className="mt-4 font-heading text-[32px] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#1e293b] sm:text-[42px]">
                  Riwayat Pemeriksaan
                </h1>
                <p className="mt-2.5 text-[15px] leading-[1.6] text-[#64748b]">
                  Pantau ulang sesi pemeriksaan Anda, lanjutkan klarifikasi AI
                  yang tertunda, dan salin kembali draf laporan resmi.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {!isGuest && (
                  <button
                    type="button"
                    onClick={() => setReloadTick((t) => t + 1)}
                    className="focus-ink inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-[#1e293b]/10 bg-white px-4 text-[13.5px] font-semibold text-[#1e293b] transition-colors hover:bg-[#d9e3f0]"
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
                    />
                    <span>Muat Ulang</span>
                  </button>
                )}
                <Link
                  href="/"
                  className="focus-ink inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#1e293b] px-5 text-[13.5px] font-semibold text-white shadow-sm transition-colors hover:bg-[#334155]"
                >
                  <Plus className="h-4 w-4" />
                  <span>Pemeriksaan Baru</span>
                </Link>
              </div>
            </div>

            {/* Filter Status Pills */}
            {!isGuest && (
              <div
                role="tablist"
                aria-label="Filter status riwayat"
                className="mt-7 flex flex-wrap gap-2"
              >
                {STATUS_FILTERS.map((filter) => {
                  const active = statusFilter === filter.id;
                  const count = counts[filter.countKey] ?? 0;
                  return (
                    <button
                      key={filter.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setStatusFilter(filter.id)}
                      className={`focus-ink inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border px-4 text-[13.5px] font-semibold transition-all ${
                        active
                          ? "border-[#1e293b] bg-[#1e293b] text-white shadow-sm"
                          : "border-[#1e293b]/10 bg-white text-[#1e293b] hover:bg-[#d9e3f0]"
                      }`}
                    >
                      <span>{filter.label}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[11px] tabular ${
                          active
                            ? "bg-white/20 text-white"
                            : "bg-[#e8eef5] text-[#64748b]"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Main Content Band (#F8FAFC) */}
        <section className="mx-auto max-w-[1280px] px-5 py-10 sm:px-10 sm:py-12">
          {isGuest ? (
            /* Guest Access Guard */
            <div className="mx-auto max-w-[540px] rounded-[28px] border border-[#1e293b]/10 bg-white p-7 text-center shadow-[0_22px_50px_-20px_rgba(30,41,59,0.16)] sm:p-10">
              <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#e8eef5] text-[#1e293b]">
                <Lock className="h-6 w-6" />
              </div>
              <h2 className="mt-5 font-heading text-[24px] font-extrabold tracking-[-0.025em] text-[#1e293b]">
                Masuk untuk Melihat Riwayat
              </h2>
              <p className="mt-2.5 text-[14.5px] leading-[1.6] text-[#64748b]">
                Riwayat pemeriksaan bersifat privat dan terikat pada akun Anda.
                Masuk terlebih dahulu atau coba instan dengan akun{" "}
                <strong className="font-semibold text-[#1e293b]">
                  Demo User
                </strong>{" "}
                (data sandbox terisolasi).
              </p>

              {demoError && (
                <div
                  role="alert"
                  className="mt-4 flex items-center justify-center gap-2 rounded-[14px] border border-[#d92d20]/25 bg-[#d92d20]/5 px-4 py-2.5 text-[13px] text-[#d92d20]"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{demoError}</span>
                </div>
              )}

              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
                <button
                  type="button"
                  disabled={demoLoading}
                  onClick={handleDemoUserLogin}
                  className="focus-ink inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-full bg-[#3b66d4] px-6 text-[14px] font-semibold text-white shadow-sm transition-colors hover:bg-[#2d54b8] disabled:opacity-70"
                >
                  {demoLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <UserCheck className="h-4 w-4" />
                  )}
                  <span>
                    {demoLoading ? "Memproses..." : "Masuk Demo User"}
                  </span>
                </button>
                <Link
                  href="/login"
                  className="focus-ink inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-[#1e293b]/15 bg-white px-6 text-[14px] font-semibold text-[#1e293b] transition-colors hover:bg-[#e8eef5]"
                >
                  <span>Buka Halaman Login</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          ) : loading ? (
            /* Loading State */
            <div className="space-y-4">
              {[0, 1, 2].map((n) => (
                <div
                  key={n}
                  className="h-[132px] animate-pulse rounded-[22px] border border-[#1e293b]/10 bg-white p-6"
                >
                  <div className="h-4 w-36 rounded-full bg-[#e8eef5]" />
                  <div className="mt-4 h-5 w-64 max-w-full rounded-full bg-[#e8eef5]" />
                  <div className="mt-3 h-4 w-96 max-w-full rounded-full bg-[#e8eef5]/70" />
                </div>
              ))}
            </div>
          ) : error ? (
            /* Error State */
            <div className="mx-auto max-w-[540px] rounded-[24px] border border-[#d92d20]/25 bg-white p-8 text-center">
              <AlertCircle className="mx-auto h-7 w-7 text-[#d92d20]" />
              <h2 className="mt-3 font-heading text-[20px] font-bold text-[#1e293b]">
                Gagal Memuat Riwayat
              </h2>
              <p className="mt-2 text-[14px] text-[#64748b]">{error}</p>
              <button
                type="button"
                onClick={() => setReloadTick((t) => t + 1)}
                className="focus-ink mt-5 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-[#1e293b] px-5 text-[13.5px] font-semibold text-white hover:bg-[#334155]"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Coba Lagi</span>
              </button>
            </div>
          ) : items.length === 0 ? (
            /* Empty State */
            <div className="mx-auto max-w-[540px] rounded-[24px] border border-[#1e293b]/10 bg-white p-8 text-center shadow-[0_14px_34px_-24px_rgba(30,41,59,0.14)] sm:p-10">
              <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#e8eef5] text-[#1e293b]">
                <Clock className="h-5 w-5" />
              </div>
              <h2 className="mt-4 font-heading text-[20px] font-extrabold text-[#1e293b]">
                {statusFilter === "all"
                  ? "Belum Ada Riwayat Pemeriksaan"
                  : "Tidak Ada Sesi di Filter Ini"}
              </h2>
              <p className="mt-2 text-[14px] leading-[1.6] text-[#64748b]">
                {statusFilter === "all"
                  ? "Mulai periksa chat mencurigakan, tautan .apk, nomor rekening, atau screenshot di halaman utama."
                  : "Coba pilih filter status lain atau buat pemeriksaan baru."}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                {statusFilter !== "all" && (
                  <button
                    type="button"
                    onClick={() => setStatusFilter("all")}
                    className="focus-ink inline-flex min-h-[44px] cursor-pointer items-center rounded-full border border-[#1e293b]/15 bg-white px-5 text-[13.5px] font-semibold text-[#1e293b] hover:bg-[#e8eef5]"
                  >
                    Tampilkan Semua
                  </button>
                )}
                <Link
                  href="/"
                  className="focus-ink inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#1e293b] px-5 text-[13.5px] font-semibold text-white hover:bg-[#334155]"
                >
                  <Plus className="h-4 w-4" />
                  <span>Pemeriksaan Baru</span>
                </Link>
              </div>
            </div>
          ) : (
            /* History Card List */
            <div className="space-y-4">
              {items.map((item) => {
                const statusMeta =
                  STATUS_META[item.session_status] ?? STATUS_META.checked;
                const categoryLabel =
                  CATEGORY_LABELS[item.category] ?? item.category;

                return (
                  <article
                    key={item.id}
                    className="rounded-[22px] border border-[#1e293b]/10 bg-white p-5 shadow-[0_14px_34px_-24px_rgba(30,41,59,0.14)] transition-shadow hover:shadow-[0_18px_40px_-24px_rgba(30,41,59,0.2)] sm:p-6"
                  >
                    <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                      {/* Left: Metadata + Identifier + Summary */}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11.5px] font-semibold ${statusMeta.badgeClass}`}
                          >
                            {statusMeta.label}
                          </span>
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e8eef5] px-2.5 py-1 text-[11.5px] font-medium text-[#1e293b]">
                            {renderInputIcon(item.input_type)}
                            <span>
                              {INPUT_TYPE_LABELS[item.input_type] ??
                                item.input_type}
                            </span>
                          </span>
                          <span className="inline-flex items-center rounded-full bg-[#f8fafc] px-2.5 py-1 text-[11.5px] font-medium text-[#64748b] border border-[#1e293b]/10">
                            {categoryLabel}
                          </span>
                          {item.is_demo && (
                            <span className="rounded-full bg-[#3b66d4]/10 px-2 py-0.5 font-mono text-[10.5px] font-medium text-[#3b66d4]">
                              DEMO
                            </span>
                          )}
                          <span className="text-[12px] text-[#64748b]">
                            {formatDate(item.created_at)}
                          </span>
                        </div>

                        <p className="mt-3 [overflow-wrap:anywhere] font-mono text-[13.5px] font-semibold text-[#1e293b]">
                          {item.masked_identifier}
                        </p>

                        <p className="mt-1.5 line-clamp-2 text-[14px] leading-[1.55] text-[#64748b]">
                          {item.public_summary || item.summary_excerpt}
                        </p>
                      </div>

                      {/* Right: Score + Actions */}
                      <div className="flex flex-wrap items-center gap-3 lg:shrink-0 lg:justify-end">
                        <span
                          className={`inline-flex min-h-[40px] items-center rounded-[14px] border px-3.5 text-[13px] font-bold tabular ${getScoreBadgeClass(
                            item.risk_level,
                          )}`}
                        >
                          {item.risk_score === null
                            ? "Menunggu Klarifikasi"
                            : `Skor ${item.risk_score}/100`}
                        </span>

                        {item.session_status === "needs_clarification" && (
                          <Link
                            href={`/?parent_check_id=${encodeURIComponent(item.id)}`}
                            className="focus-ink inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#3b66d4] px-4 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#2d54b8]"
                          >
                            <span>Lanjutkan Klarifikasi</span>
                            <ArrowRight className="h-4 w-4" />
                          </Link>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setSelectedItem(item);
                            setCopiedDraft(false);
                          }}
                          className="focus-ink inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-[#1e293b]/15 bg-white px-4 text-[13.5px] font-semibold text-[#1e293b] transition-colors hover:bg-[#e8eef5]"
                        >
                          <FileText className="h-4 w-4" />
                          <span>Lihat Ulang Detail</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Detail Modal */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1e293b]/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="history-detail-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedItem(null);
              setCopiedDraft(false);
            }
          }}
        >
          <div className="max-h-[90vh] w-full max-w-[720px] overflow-y-auto rounded-[28px] border border-[#1e293b]/10 bg-white p-6 shadow-[0_30px_70px_-20px_rgba(30,41,59,0.35)] sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11.5px] font-semibold ${
                      (
                        STATUS_META[selectedItem.session_status] ??
                        STATUS_META.checked
                      ).badgeClass
                    }`}
                  >
                    {
                      (
                        STATUS_META[selectedItem.session_status] ??
                        STATUS_META.checked
                      ).label
                    }
                  </span>
                  <span className="font-mono text-[11.5px] text-[#64748b]">
                    {selectedItem.analysis_mode}
                  </span>
                </div>
                <h2
                  id="history-detail-title"
                  className="mt-2.5 font-heading text-[22px] font-extrabold tracking-[-0.025em] text-[#1e293b]"
                >
                  {CATEGORY_LABELS[selectedItem.category] ??
                    selectedItem.category}
                </h2>
                <p className="mt-1 [overflow-wrap:anywhere] font-mono text-[13px] font-medium text-[#64748b]">
                  {selectedItem.masked_identifier} ·{" "}
                  {formatDate(selectedItem.created_at)}
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup detail"
                onClick={() => {
                  setSelectedItem(null);
                  setCopiedDraft(false);
                }}
                className="focus-ink inline-flex h-[44px] w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#e8eef5] text-[#1e293b] transition-colors hover:bg-[#d9e3f0]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Summary */}
            <div className="mt-6 rounded-[20px] border border-[#1e293b]/10 bg-[#f8fafc] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748b]">
                  Ringkasan Pemeriksaan
                </p>
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[12px] font-bold tabular ${getScoreBadgeClass(
                    selectedItem.risk_level,
                  )}`}
                >
                  {selectedItem.risk_score === null
                    ? "Menunggu Klarifikasi"
                    : `Skor ${selectedItem.risk_score}/100`}
                </span>
              </div>
              <p className="mt-2.5 text-[14.5px] leading-[1.6] text-[#1e293b]">
                {selectedItem.public_summary || selectedItem.summary_excerpt}
              </p>
              {selectedItem.agent_reasoning && (
                <p className="mt-3 border-t border-[#1e293b]/10 pt-3 text-[13.5px] leading-[1.55] text-[#64748b]">
                  <strong className="font-semibold text-[#1e293b]">
                    Catatan Agen:
                  </strong>{" "}
                  {selectedItem.agent_reasoning}
                </p>
              )}
            </div>

            {/* Agent Plan */}
            {Array.isArray(selectedItem.agent_plan) &&
              selectedItem.agent_plan.length > 0 && (
                <div className="mt-5">
                  <h3 className="font-heading text-[15px] font-bold text-[#1e293b]">
                    Rencana AI Agent
                  </h3>
                  <ol className="mt-2.5 space-y-2">
                    {selectedItem.agent_plan.map((step, idx) => (
                      <li
                        key={step.id ?? idx}
                        className="flex items-start gap-3 rounded-[16px] border border-[#1e293b]/10 bg-[#f8fafc] px-3.5 py-2.5 text-[13.5px]"
                      >
                        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1e293b] font-mono text-[11px] font-semibold text-white">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#1e293b]">
                            {step.label}
                          </p>
                          <p className="text-[12.5px] text-[#64748b]">
                            {step.reason}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

            {/* Tool Trace */}
            {Array.isArray(selectedItem.tool_trace) &&
              selectedItem.tool_trace.length > 0 && (
                <div className="mt-5">
                  <h3 className="font-heading text-[15px] font-bold text-[#1e293b]">
                    Jejak Eksekusi Tool
                  </h3>
                  <div className="mt-2.5 space-y-2">
                    {selectedItem.tool_trace.map((trace, idx) => (
                      <div
                        key={`${trace.tool}-${idx}`}
                        className="rounded-[16px] bg-[#1e293b] px-4 py-3 text-white"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-[12px] font-semibold text-[#e8eef5]">
                            {trace.tool}()
                          </span>
                          <span className="font-mono text-[11px] text-white/70 tabular">
                            {typeof trace.durationMs === "number"
                              ? `${trace.durationMs} ms · `
                              : ""}
                            {trace.status}
                          </span>
                        </div>
                        <p className="mt-1 text-[12.5px] leading-[1.5] text-white/80">
                          {trace.summary}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {/* Official Report Draft */}
            {selectedItem.official_report_draft && (
              <div className="mt-6 rounded-[20px] border border-[#3b66d4]/25 bg-[#e8eef5] p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-heading text-[15px] font-bold text-[#1e293b]">
                      Draf Laporan Resmi Siap Salin
                    </p>
                    <p className="text-[12px] text-[#64748b]">
                      {selectedItem.report_status
                        ? (REPORT_STATUS_LABELS[selectedItem.report_status] ??
                          selectedItem.report_status)
                        : "Tercatat"}
                      {selectedItem.webhook_dispatched
                        ? " · Notifikasi Webhook terkirim"
                        : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyDraft(selectedItem.official_report_draft ?? "")
                    }
                    className="focus-ink inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-[#3b66d4] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#2d54b8]"
                  >
                    {copiedDraft ? (
                      <>
                        <Check className="h-4 w-4" />
                        <span>Tersalin!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        <span>Salin Draf</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="mt-3 max-h-[220px] overflow-auto whitespace-pre-wrap rounded-[14px] border border-[#1e293b]/10 bg-white p-3.5 font-mono text-[12px] leading-[1.6] text-[#1e293b]">
                  {selectedItem.official_report_draft}
                </pre>
              </div>
            )}

            {/* Disclaimer + Modal Footer */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#1e293b]/10 pt-4">
              <p className="inline-flex items-center gap-1.5 text-[12px] text-[#64748b]">
                <ShieldAlert className="h-4 w-4 shrink-0 text-[#64748b]" />
                <span>Indikasi risiko awal — bukan bukti atau vonis hukum.</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {selectedItem.session_status === "needs_clarification" && (
                  <Link
                    href={`/?parent_check_id=${encodeURIComponent(selectedItem.id)}`}
                    className="focus-ink inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#3b66d4] px-5 text-[13.5px] font-semibold text-white hover:bg-[#2d54b8]"
                  >
                    <span>Lanjutkan Klarifikasi</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedItem(null);
                    setCopiedDraft(false);
                  }}
                  className="focus-ink inline-flex min-h-[44px] cursor-pointer items-center rounded-full border border-[#1e293b]/15 bg-white px-5 text-[13.5px] font-semibold text-[#1e293b] hover:bg-[#e8eef5]"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <TrustCheckFooter />
    </div>
  );
}
