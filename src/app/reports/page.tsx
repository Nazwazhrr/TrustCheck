"use client";

import Link from "next/link";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, RotateCcw, Search } from "lucide-react";
import { CATEGORY_LABELS } from "@/lib/trustcheck-types";
import type { RiskLevel, ScamCategory } from "@/lib/agent/types";
import { TrustCheckFooter } from "@/components/TrustCheckFooter";

gsap.registerPlugin(ScrollTrigger);

interface PublicReportRow {
  id: string;
  input_type: string;
  masked_identifier: string;
  public_summary: string;
  category: ScamCategory;
  risk_score: number;
  risk_level: RiskLevel;
  public_indicators: string[];
  similar_count: number;
  is_demo: boolean;
  created_at: string;
}

const CATEGORY_FILTERS: { id: string; label: string }[] = [
  { id: "all", label: "Semua" },
  { id: "apk_malware", label: "File .APK" },
  { id: "phishing_link", label: "Link Phishing" },
  { id: "marketplace_fraud", label: "Penipuan Olshop" },
  { id: "fake_cs", label: "CS Palsu" },
  { id: "investment_scam", label: "Investasi Bodong" },
  { id: "other", label: "Indikasi Lainnya" },
];

export default function ReportsArchivePage() {
  const [scope, setScope] = useState<"all" | "demo" | "production">(() => {
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search).get("scope");
      if (sp === "demo" || sp === "production") return sp;
    }
    return "all";
  });
  const [category, setCategory] = useState(() => {
    if (typeof window !== "undefined") {
      const cat = new URLSearchParams(window.location.search).get("category");
      if (cat && CATEGORY_FILTERS.some((c) => c.id === cat)) return cat;
    }
    return "all";
  });
  const [queryInput, setQueryInput] = useState(() => {
    if (typeof window !== "undefined") {
      return new URLSearchParams(window.location.search).get("q") ?? "";
    }
    return "";
  });
  const [activeQuery, setActiveQuery] = useState(() => {
    if (typeof window !== "undefined") {
      return new URLSearchParams(window.location.search).get("q") ?? "";
    }
    return "";
  });
  const [items, setItems] = useState<PublicReportRow[]>([]);
  const [visibleCount, setVisibleCount] = useState(10);
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});
  const [loadedKey, setLoadedKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const currentFilterKey = `${scope}|${category}|${activeQuery}`;
  const loading = loadedKey !== currentFilterKey;

  const heroSectionRef = useRef<HTMLElement>(null);
  const heroBgRef = useRef<HTMLImageElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mm = gsap.matchMedia();
    let lenis: Lenis | null = null;
    let tickerCallback: ((time: number) => void) | null = null;

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      lenis = new Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });
      lenis.on("scroll", ScrollTrigger.update);

      tickerCallback = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(tickerCallback);
      gsap.ticker.lagSmoothing(0);

      const ctx = gsap.context(() => {
        if (heroSectionRef.current && heroBgRef.current) {
          gsap.to(heroBgRef.current, {
            y: 64,
            scale: 1.08,
            ease: "none",
            scrollTrigger: {
              trigger: heroSectionRef.current,
              start: "top top",
              end: "bottom top",
              scrub: 0.7,
            },
          });
        }
      });

      return () => ctx.revert();
    });

    return () => {
      if (tickerCallback) gsap.ticker.remove(tickerCallback);
      lenis?.destroy();
      mm.revert();
    };
  }, []);

  useEffect(() => {
    if (loading || items.length === 0 || !gridRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const cards = gridRef.current.querySelectorAll("article");
    if (cards.length === 0) return;

    const tween = gsap.fromTo(
      cards,
      { y: 26, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.55,
        stagger: 0.08,
        ease: "power3.out",
      },
    );
    return () => {
      tween.kill();
    };
  }, [loading, items]);

  useEffect(() => {
    let active = true;
    const qs = new URLSearchParams({
      mode: "public",
      scope,
      category,
      q: activeQuery,
    });

    if (typeof window !== "undefined") {
      const urlQs = new URLSearchParams();
      if (scope !== "all") urlQs.set("scope", scope);
      if (category !== "all") urlQs.set("category", category);
      if (activeQuery) urlQs.set("q", activeQuery);
      const nextUrl = urlQs.toString()
        ? `${window.location.pathname}?${urlQs.toString()}`
        : window.location.pathname;
      window.history.replaceState(null, "", nextUrl);
    }

    fetch(`/api/reports?${qs.toString()}`)
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        if (!ok || !data.ok) {
          setError(data.error || "Gagal memuat arsip laporan.");
        } else {
          setError(null);
          setItems(data.items ?? []);
          setVisibleCount(10);
        }
        setLoadedKey(currentFilterKey);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Gagal memuat arsip.");
        setLoadedKey(currentFilterKey);
      });
    return () => {
      active = false;
    };
  }, [scope, category, activeQuery, currentFilterKey]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setActiveQuery(queryInput.trim());
  }

  function handleReset() {
    setScope("all");
    setCategory("all");
    setQueryInput("");
    setActiveQuery("");
  }

  function getRiskTagClass(level: RiskLevel) {
    if (level === "high") return "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]";
    if (level === "medium") return "border-[#FED7AA] bg-[#FFF7ED] text-[#9A3412]";
    return "border-[#99F6E4] bg-[#F0FDFA] text-[#115E59]";
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F9FC] text-[#0F172A]">
      <main className="flex-1">
        {/* Top Editorial Header Band with Custom Archive Background */}
        <section
          ref={heroSectionRef}
          className="relative overflow-hidden border-b border-[#E2E8F0] bg-[#F7F9FC] pb-12 pt-28 sm:pb-20 sm:pt-32"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 hidden md:block"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={heroBgRef}
              src="/reports-archive-hero.jpg"
              alt=""
              className="h-full w-full object-cover object-[85%_38%] will-change-transform"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(90deg, #F7F9FC 0%, #F7F9FC 32%, rgba(247,249,252,0.72) 48%, rgba(247,249,252,0.06) 68%, rgba(247,249,252,0) 100%)",
              }}
            />
          </div>

          <div className="relative z-10 mx-auto max-w-[1240px] px-5 sm:px-8">
            <div className="max-w-[580px]">
              <div className="flex items-center gap-2.5">
                <span className="inline-block h-[2px] w-5 rounded-full bg-[#2554D7]" />
                <span className="text-[13px] font-semibold text-[#2554D7]">
                  Arsip Publik Terverifikasi
                </span>
              </div>
              <h1 className="mt-3 font-heading text-[34px] font-extrabold leading-[1.06] tracking-[-0.03em] text-[#0F172A] sm:text-[46px]">
                <span className="hero-line-mask">
                  <span className="hero-line-1">Arsip Laporan Komunitas</span>
                </span>
              </h1>
              <p className="mt-3 max-w-[52ch] text-[15px] leading-[1.6] text-[#334155]">
                Seluruh entri dibaca dari view aman{" "}
                <code className="font-mono text-[13px] text-[#0F172A]">
                  public_scam_reports
                </code>{" "}
                dengan penyamaran identitas otomatis (0% PII mentah).
              </p>

              {/* Scope Switcher */}
              <div
                role="group"
                aria-label="Filter cakupan data laporan"
                className="mt-6 inline-flex rounded-full border border-[#0F172A]/12 bg-white p-1 shadow-xs"
              >
                {(
                  [
                    { id: "all", label: "Semua" },
                    { id: "demo", label: "Sandbox Demo" },
                    { id: "production", label: "Produksi" },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setScope(s.id)}
                    className={`min-h-[36px] cursor-pointer rounded-full px-4 text-[12.5px] font-semibold transition-colors ${
                      scope === s.id
                        ? "bg-[#0F172A] text-white"
                        : "text-[#64748B] hover:text-[#0F172A]"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-[1240px] px-5 pb-16 sm:px-8">
          {/* Search & Category Filter */}
          <div className="anim-fade-2 mt-8 rounded-[20px] border border-[#0F172A]/10 bg-white p-5 shadow-[0_14px_34px_-22px_rgba(15,23,42,0.14)]">
            <form
              onSubmit={handleSearch}
              className="flex flex-col gap-3 sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="text"
                  value={queryInput}
                  onChange={(e) => setQueryInput(e.target.value)}
                  placeholder="Cari nomor, rekening, atau domain..."
                  aria-label="Cari nomor, rekening, atau domain di arsip"
                  className="focus-ink min-h-[46px] w-full rounded-full border border-[#0F172A]/14 bg-[#F7F9FC] pl-11 pr-4 text-[14px] text-[#0F172A] placeholder:text-[#64748B]"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="focus-ink inline-flex min-h-[46px] flex-1 cursor-pointer items-center justify-center rounded-full bg-[#0F172A] px-6 text-[13.5px] font-semibold text-white hover:bg-[#1E293B] sm:flex-initial"
                >
                  Cari di Arsip
                </button>
                {(scope !== "all" || category !== "all" || activeQuery) && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="focus-ink inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#EEF2F7] px-5 text-[13.5px] font-semibold text-[#0F172A] hover:bg-[#E2E8F0]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </form>

            <div
              role="group"
              aria-label="Filter kategori modus"
              className="mt-4 flex flex-wrap gap-2"
            >
              {CATEGORY_FILTERS.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`min-h-[34px] cursor-pointer rounded-full px-3.5 text-[12.5px] font-semibold transition-colors ${
                    category === cat.id
                      ? "bg-[#2554D7] text-white"
                      : "bg-[#EEF2F7] text-[#334155] hover:bg-[#E2E8F0]"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Results */}
          <div className="mt-8">
            {loading ? (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {[1, 2].map((n) => (
                  <div
                    key={n}
                    className="h-48 animate-pulse rounded-[20px] border border-[#E2E8F0] bg-white"
                  />
                ))}
              </div>
            ) : error ? (
              <div className="rounded-[20px] border border-[#FECACA] bg-[#FEF2F2] p-6 text-[14px] font-medium text-[#991B1B]">
                {error}
              </div>
            ) : items.length === 0 ? (
              <div className="rounded-[20px] border border-[#0F172A]/10 bg-white p-10 text-center">
                <p className="font-heading text-[20px] font-bold text-[#0F172A]">
                  Belum ada laporan terpublikasi yang cocok.
                </p>
                <p className="mt-2 text-[14px] text-[#64748B]">
                  Coba ubah kata kunci atau periksa bukti baru di halaman utama.
                </p>
                <Link
                  href="/"
                  className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#0F172A] px-6 text-[13.5px] font-semibold text-white hover:bg-[#1E293B]"
                >
                  <span>Bedah Bukti Sekarang</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            ) : (
              <>
                <div className="mb-4 flex items-center justify-between text-[13px] font-medium text-[#64748B]">
                  <span>
                    Menampilkan{" "}
                    <strong className="font-semibold text-[#0F172A] tabular">
                      {Math.min(visibleCount, items.length)}
                    </strong>{" "}
                    dari{" "}
                    <strong className="font-semibold text-[#0F172A] tabular">
                      {items.length}
                    </strong>{" "}
                    laporan terverifikasi
                  </span>
                </div>
                <div ref={gridRef} className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {items.slice(0, visibleCount).map((item) => {
                  const isExpanded = Boolean(expandedCards[item.id]);
                  const indicators = Array.isArray(item.public_indicators)
                    ? item.public_indicators
                    : [];
                  const shownIndicators = isExpanded
                    ? indicators
                    : indicators.slice(0, 3);
                  const hiddenCount = Math.max(0, indicators.length - 3);
                  return (
                  <article
                    key={item.id}
                    className="flex flex-col justify-between rounded-[20px] border border-[#0F172A]/10 bg-white p-6 shadow-[0_14px_34px_-24px_rgba(15,23,42,0.14)] transition-transform duration-300 hover:-translate-y-1"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2.5">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span
                            className={`inline-flex items-center rounded-[8px] border px-2.5 py-1 text-[12px] font-bold tabular ${getRiskTagClass(item.risk_level)}`}
                          >
                            Skor {item.risk_score}/100
                          </span>
                          <h2 className="font-heading text-[15.5px] font-extrabold text-[#0F172A]">
                            {CATEGORY_LABELS[item.category] ?? item.category}
                          </h2>
                        </div>

                        <p className="text-[12px] font-medium text-[#64748B]">
                          {item.is_demo ? "Sandbox Demo · " : ""}
                          <span className="tabular font-semibold text-[#334155]">
                            {item.similar_count} laporan serupa
                          </span>
                        </p>
                      </div>

                      <p className="mt-4 [overflow-wrap:anywhere] font-mono text-[13px] font-semibold text-[#0F172A]">
                        {item.masked_identifier}
                      </p>

                      <p className="mt-2 text-[14.5px] leading-[1.6] text-[#334155]">
                        {item.public_summary}
                      </p>

                      {indicators.length > 0 && (
                        <ul className="mt-4 flex flex-wrap items-center gap-1.5">
                          {shownIndicators.map((ind, idx) => (
                            <li
                              key={idx}
                              className="rounded-[8px] bg-[#F1F5F9] px-2.5 py-1 text-[12px] font-medium text-[#334155]"
                            >
                              {ind}
                            </li>
                          ))}
                          {hiddenCount > 0 && (
                            <li>
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedCards((prev) => ({
                                    ...prev,
                                    [item.id]: !isExpanded,
                                  }))
                                }
                                className="cursor-pointer rounded-[8px] border border-[#0F172A]/12 bg-white px-2.5 py-1 text-[12px] font-semibold text-[#2554D7] hover:bg-[#EEF2F7]"
                              >
                                {isExpanded ? "Ringkas" : `+${hiddenCount} lainnya`}
                              </button>
                            </li>
                          )}
                        </ul>
                      )}
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-[#E2E8F0] pt-3.5 text-[12px] text-[#64748B]">
                      <span>
                        Diterbitkan{" "}
                        {new Date(item.created_at).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                      <span>Indikasi awal · Non-PII</span>
                    </div>
                  </article>
                  );
                })}
              </div>
              {visibleCount < items.length && (
                <div className="mt-8 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + 10)}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-[#0F172A]/15 bg-white px-6 text-[13.5px] font-semibold text-[#0F172A] shadow-xs transition-colors hover:bg-[#EEF2F7]"
                  >
                    <span>Muat Lebih Banyak ({items.length - visibleCount} lagi)</span>
                  </button>
                </div>
              )}
              </>
            )}
          </div>
        </div>
      </main>

      <TrustCheckFooter />
    </div>
  );
}
