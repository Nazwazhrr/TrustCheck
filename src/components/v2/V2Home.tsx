"use client";

import Link from "next/link";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef, useState, type ReactNode } from "react";

gsap.registerPlugin(ScrollTrigger);
import {
  ArrowRight,
  Check,
  Copy,
  Eye,
  EyeOff,
  ImagePlus,
  Loader2,
  PhoneCall,
  ShieldAlert,
  Trash2,
  UserCheck,
} from "lucide-react";
import { useAppSession } from "@/components/AppSessionProvider";
import {
  BANK_EMERGENCY_GUIDES,
  INPUT_TABS,
  type BankEmergencyGuide,
} from "@/lib/trustcheck-types";
import { TrustCheckLogoMark } from "@/components/TrustCheckNavbar";
import { TrustCheckFooter } from "@/components/TrustCheckFooter";
import {
  EvidenceAnatomyCard,
  VerdictMonolith,
} from "@/components/home/VerdictPanel";

const THREAT_CARDS = [
  {
    id: "apk",
    tilt: "",
    image: "/polaroid-apk.jpg",
    alt: "Paket kurir di lantai keramik di samping ponsel",
    tag: "Modus 01 · Malware",
    title: "Resi & File .APK Kurir",
    desc: "Deteksi tautan unduhan .apk dan domain ekspedisi tiruan dengan Objective Risk Floor ≥ 75.",
  },
  {
    id: "phishing",
    tilt: "",
    image: "/polaroid-phishing.jpg",
    alt: "Kartu debit dan ponsel di meja dekat jendela",
    tag: "Modus 02 · Phishing",
    title: "Tarif Bank & Pancingan OTP",
    desc: "Netralkan (defang) tautan tiruan bank dan tandai upaya pencurian PIN atau kode OTP.",
  },
  {
    id: "olshop",
    tilt: "",
    image: "/polaroid-olshop.jpg",
    alt: "Kotak ponsel dan paket belanja online",
    tag: "Modus 03 · Non-Rekber",
    title: "Jual-Beli & Desakan DP",
    desc: "Identifikasi pola tolak rekening bersama, harga tidak wajar, dan tekanan transfer cepat.",
  },
] as const;

function RevealBlock({
  children,
  delayMs = 0,
  className = "",
}: {
  children: ReactNode;
  delayMs?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (
      typeof IntersectionObserver === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      const id = window.requestAnimationFrame(() => setVisible(true));
      return () => window.cancelAnimationFrame(id);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.05, rootMargin: "0px 0px -16px 0px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      data-visible={visible ? "true" : "false"}
      style={delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={`reveal-up ${className}`}
    >
      {children}
    </div>
  );
}

function CurtainPhoto({
  src,
  alt,
  className = "",
  delayMs = 0,
}: {
  src: string;
  alt: string;
  className?: string;
  delayMs?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (
      typeof IntersectionObserver === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      const id = window.requestAnimationFrame(() => setVisible(true));
      return () => window.cancelAnimationFrame(id);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      data-visible={visible ? "true" : "false"}
      style={delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
      className="curtain-reveal overflow-hidden rounded-[14px] bg-[#EEF2F7] ring-1 ring-inset ring-black/6"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        style={delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
        className={className}
      />
    </div>
  );
}

function TiltThreatCard({
  children,
  tiltClass,
}: {
  children: ReactNode;
  tiltClass: string;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<{
    transform?: string;
    glare?: string;
  }>({});

  function handleMove(e: React.PointerEvent<HTMLDivElement>) {
    if (
      e.pointerType !== "mouse" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * 8;
    const ry = (px - 0.5) * 10;
    setStyle({
      transform: `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-6px) scale(1.015)`,
      glare: `radial-gradient(circle at ${(px * 100).toFixed(0)}% ${(py * 100).toFixed(0)}%, rgba(255,255,255,0.45), transparent 58%)`,
    });
  }

  function handleLeave() {
    setStyle({});
  }

  return (
    <div
      ref={cardRef}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      style={
        style.transform
          ? {
              transform: style.transform,
              transition: "transform 120ms cubic-bezier(0.22, 1, 0.36, 1)",
            }
          : {
              transition: "transform 420ms cubic-bezier(0.16, 1, 0.3, 1)",
            }
      }
      className={`group relative h-full rounded-[22px] border border-[#0F172A]/10 bg-[#F1F5F9] p-3.5 text-[#0F172A] shadow-[0_18px_38px_-18px_rgba(15,23,42,0.16)] ${tiltClass}`}
    >
      {style.glare && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 rounded-[22px]"
          style={{ background: style.glare }}
        />
      )}
      {children}
    </div>
  );
}

export function V2Home() {
  const session = useAppSession();
  const [revealEnvelope, setRevealEnvelope] = useState(false);

  // State for Band 6 Bento ("Transparansi & aksi penyelamatan")
  const [privateNote, setPrivateNote] = useState("");
  const [optInScreenshot, setOptInScreenshot] = useState(false);
  const [needLoginPrompt, setNeedLoginPrompt] = useState(false);
  const [rescueTab, setRescueTab] = useState<"script" | "emergency">("script");
  const [bankSelection, setBankSelection] = useState<{
    analysisId: string | null;
    bank: BankEmergencyGuide["id"];
  }>({ analysisId: null, bank: "BCA" });
  const recommendedChannel = session.analysis?.suggestedAction?.recommendedBankChannel;
  const matchedGuideBank = BANK_EMERGENCY_GUIDES.find(
    (g) => g.id === recommendedChannel,
  )?.id;
  const selectedBank: BankEmergencyGuide["id"] =
    bankSelection.analysisId === (session.analysis?.id ?? null)
      ? bankSelection.bank
      : (matchedGuideBank ?? "BCA");
  const setSelectedBank = (bank: BankEmergencyGuide["id"]) =>
    setBankSelection({ analysisId: session.analysis?.id ?? null, bank });
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const [copiedScript, setCopiedScript] = useState(false);
  const [copiedDraft, setCopiedDraft] = useState(false);

  const formFileRef = useRef<HTMLInputElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const pageRootRef = useRef<HTMLDivElement>(null);
  const heroSectionRef = useRef<HTMLElement>(null);
  const heroTextRef = useRef<HTMLDivElement>(null);
  const heroPhotoRef = useRef<HTMLImageElement>(null);
  const ctaBtnRef = useRef<HTMLButtonElement>(null);
  const cekBuktiSectionRef = useRef<HTMLElement>(null);
  const cekBuktiCardRef = useRef<HTMLFormElement>(null);
  const caraKerjaRef = useRef<HTMLElement>(null);
  const caraKerjaLineRef = useRef<HTMLDivElement>(null);
  const photo1ParallaxRef = useRef<HTMLDivElement>(null);
  const photo2ParallaxRef = useRef<HTMLDivElement>(null);
  const threatSectionRef = useRef<HTMLElement>(null);
  const bentoSectionRef = useRef<HTMLElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [tabIndicator, setTabIndicator] = useState({ left: 8, width: 88 });

  useEffect(() => {
    const activeIdx = INPUT_TABS.findIndex((t) => t.id === session.inputType);
    const btn = tabRefs.current[activeIdx >= 0 ? activeIdx : 0];
    if (btn) {
      setTabIndicator({ left: btn.offsetLeft, width: btn.offsetWidth });
    }
  }, [session.inputType]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const mm = gsap.matchMedia();
    let lenis: Lenis | null = null;
    let tickerCallback: ((time: number) => void) | null = null;

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      lenis = new Lenis({
        duration: 1.2,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });
      lenisRef.current = lenis;
      lenis.on("scroll", ScrollTrigger.update);

      tickerCallback = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(tickerCallback);
      gsap.ticker.lagSmoothing(0);

      const ctx = gsap.context(() => {
        // 1. Scroll-scrubbed Hero parallax + text drift
        if (heroSectionRef.current && heroPhotoRef.current && heroTextRef.current) {
          gsap.to(heroPhotoRef.current, {
            y: 96,
            scale: 1.12,
            ease: "none",
            scrollTrigger: {
              trigger: heroSectionRef.current,
              start: "top top",
              end: "bottom top",
              scrub: 0.7,
            },
          });
          gsap.to(heroTextRef.current, {
            y: -42,
            opacity: 0.35,
            ease: "none",
            scrollTrigger: {
              trigger: heroSectionRef.current,
              start: "top top",
              end: "bottom top",
              scrub: 0.7,
            },
          });
        }

        // 1b. 3D Perspective Rise on #cek-bukti form card
        if (cekBuktiSectionRef.current && cekBuktiCardRef.current) {
          gsap.fromTo(
            cekBuktiCardRef.current,
            {
              y: 90,
              scale: 0.88,
              rotateX: 14,
              transformPerspective: 1200,
              transformOrigin: "center top",
            },
            {
              y: 0,
              scale: 1,
              rotateX: 0,
              ease: "none",
              scrollTrigger: {
                trigger: cekBuktiSectionRef.current,
                start: "top 95%",
                end: "top 32%",
                scrub: 0.65,
              },
            },
          );
        }

        // 2. Scroll-scrubbed progress spine + dramatic counter-moving diptych photos in #cara-kerja
        if (caraKerjaRef.current && photo1ParallaxRef.current && photo2ParallaxRef.current) {
          if (caraKerjaLineRef.current) {
            gsap.fromTo(
              caraKerjaLineRef.current,
              { scaleY: 0 },
              {
                scaleY: 1,
                ease: "none",
                scrollTrigger: {
                  trigger: caraKerjaRef.current,
                  start: "top 65%",
                  end: "bottom 75%",
                  scrub: 0.5,
                },
              },
            );
          }
          gsap.fromTo(
            photo1ParallaxRef.current,
            { y: 36, rotate: -2, scale: 0.98 },
            {
              y: -36,
              rotate: 1,
              scale: 1.01,
              ease: "none",
              scrollTrigger: {
                trigger: caraKerjaRef.current,
                start: "top bottom",
                end: "bottom top",
                scrub: 0.75,
              },
            },
          );
          gsap.fromTo(
            photo2ParallaxRef.current,
            { y: -24, rotate: 2, scale: 0.98 },
            {
              y: 36,
              rotate: -1,
              scale: 1.01,
              ease: "none",
              scrollTrigger: {
                trigger: caraKerjaRef.current,
                start: "top bottom",
                end: "bottom top",
                scrub: 0.75,
              },
            },
          );
        }

        // 3. Dramatic scroll-scrubbed 3D card deck unfold in "Terhindar sebelum klik."
        if (threatSectionRef.current) {
          const cards = gsap.utils.toArray<HTMLElement>("[data-threat-card]");
          if (cards.length === 3) {
            gsap.fromTo(
              cards,
              {
                x: (i) => (i === 0 ? 220 : i === 2 ? -220 : 0),
                y: 120,
                rotation: (i) => (i === 0 ? -18 : i === 2 ? 18 : 0),
                scale: 0.78,
                opacity: 0.15,
              },
              {
                x: 0,
                y: 0,
                rotation: 0,
                scale: 1,
                opacity: 1,
                ease: "power2.out",
                stagger: 0.08,
                scrollTrigger: {
                  trigger: threatSectionRef.current,
                  start: "top 95%",
                  end: "center 52%",
                  scrub: 0.8,
                },
              },
            );
          }
        }

        // 4. Bento 3D staggered lift on scroll
        if (bentoSectionRef.current) {
          const bentoCards = gsap.utils.toArray<HTMLElement>("[data-bento-card]");
          if (bentoCards.length > 0) {
            gsap.fromTo(
              bentoCards,
              { y: 48, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.8,
                stagger: 0.12,
                ease: "power3.out",
                scrollTrigger: {
                  trigger: bentoSectionRef.current,
                  start: "top 78%",
                  once: true,
                },
              },
            );
          }
        }
      }, pageRootRef);

      return () => {
        ctx.revert();
      };
    });

    const rootEl = pageRootRef.current;
    let resizeRaf: number | null = null;
    let resizeObserver: ResizeObserver | null = null;
    if (rootEl && typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        if (resizeRaf !== null) cancelAnimationFrame(resizeRaf);
        resizeRaf = requestAnimationFrame(() => {
          lenisRef.current?.resize();
          ScrollTrigger.refresh();
        });
      });
      resizeObserver.observe(rootEl);
    }

    return () => {
      if (resizeRaf !== null) cancelAnimationFrame(resizeRaf);
      resizeObserver?.disconnect();
      if (tickerCallback) {
        gsap.ticker.remove(tickerCallback);
      }
      lenis?.destroy();
      lenisRef.current = null;
      mm.revert();
    };
  }, []);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      lenisRef.current?.resize();
      ScrollTrigger.refresh();
    });
    return () => cancelAnimationFrame(raf);
  }, [
    session.analysis?.id,
    session.analysis?.sessionStatus,
    session.isStreaming,
    session.visibleTraceCount,
    rescueTab,
  ]);

  function handleCtaMouseMove(e: React.PointerEvent<HTMLButtonElement>) {
    if (
      e.pointerType !== "mouse" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const btn = ctaBtnRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.24;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.28;
    gsap.to(btn, { x: dx, y: dy, duration: 0.3, ease: "power2.out" });
  }

  function handleCtaMouseLeave() {
    const btn = ctaBtnRef.current;
    if (!btn) return;
    gsap.to(btn, {
      x: 0,
      y: 0,
      duration: 0.55,
      ease: "elastic.out(1, 0.45)",
    });
  }

  const activeBankGuide =
    BANK_EMERGENCY_GUIDES.find((b) => b.id === selectedBank) ??
    BANK_EMERGENCY_GUIDES[0];

  const activeTabMeta =
    INPUT_TABS.find((t) => t.id === session.inputType) ?? INPUT_TABS[0];

  function scrollToElement(id: string) {
    window.requestAnimationFrame(() => {
      const target = document.getElementById(id);
      if (!target) return;
      if (lenisRef.current) {
        lenisRef.current.scrollTo(target, { offset: -80, duration: 1.05 });
      } else {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  }

  function handleComposerSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!session.inputText.trim() && !session.screenshotFile) return;
    void session.runCheck();
    scrollToElement("hasil-bedah");
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      session.uploadScreenshot(file);
      scrollToElement("cek-bukti");
    }
    e.target.value = "";
  }

  function handleEmergencyChange(checked: boolean) {
    session.setEmergencyChecked(checked);
    if (checked) {
      setRescueTab("emergency");
      scrollToElement("bento-aksi");
    }
  }

  function handleCopy(text: string, which: "script" | "draft") {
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

  async function handleBentoReportClick() {
    if (session.demoRole === "guest") {
      setNeedLoginPrompt(true);
      return;
    }
    setNeedLoginPrompt(false);
    await session.submitReport(privateNote, optInScreenshot);
  }

  function handleReset() {
    session.resetCheck();
    scrollToElement("cek-bukti");
  }

  return (
    <div
      ref={pageRootRef}
      className="flex min-h-screen flex-col bg-[#F7F9FC] text-[#0F172A]"
    >
      <main className="flex-1">
        {/* =================================================================
            BAND 1 (V1 SIGNATURE HERO): Full-Bleed Right Portrait + Pill Bar
           ================================================================= */}
        <section
          ref={heroSectionRef}
          className="relative overflow-hidden bg-[#F7F9FC] pb-20 pt-28 sm:pb-28 sm:pt-32 lg:min-h-[100svh] lg:pb-32 lg:pt-36"
        >
          {/* Right-aligned daylight photography fading smoothly into cool canvas */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 hidden lg:block"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={heroPhotoRef}
              src="/hero-trustcheck.jpg"
              alt=""
              className="h-full w-full object-cover object-right will-change-transform"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(90deg, #F7F9FC 0%, #F7F9FC 36%, rgba(247,249,252,0.92) 49%, rgba(247,249,252,0.20) 72%, rgba(247,249,252,0) 100%)",
              }}
            />
          </div>

          <div className="relative z-10 mx-auto max-w-[1240px] px-5 sm:px-8">
            <div ref={heroTextRef} className="max-w-[580px] will-change-transform">
              <div className="anim-fade-1 mb-4 flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="inline-block h-[2px] w-5 rounded-full bg-[#2554D7]"
                />
                <span className="text-[13px] font-semibold text-[#2554D7]">
                  Verifikasi Pra-Transaksi · Tanpa Login
                </span>
              </div>

              <h1 className="font-heading text-[clamp(38px,5vw,66px)] font-extrabold leading-[1.03] tracking-[-0.036em] text-[#0F172A]">
                <span className="hero-line-mask">
                  <span className="hero-line-1">Ragu mau transfer?</span>
                </span>
                <span className="hero-line-mask">
                  <span className="hero-line-2">Bedah dulu sebelum</span>
                </span>
                <span className="hero-line-mask">
                  <span className="hero-line-3">uang pindah.</span>
                </span>
              </h1>

              <p className="anim-fade-2 mt-5 max-w-[490px] text-[16px] leading-[1.62] text-[#334155] sm:text-[17px]">
                Tempel chat WhatsApp, tautan{" "}
                <span className="font-mono text-[14.5px] font-semibold text-[#0F172A]">
                  .apk
                </span>
                , screenshot, atau rekening — AI Agent TrustCheck membedah
                indikasi risikonya sebelum kamu klik.
              </p>

              {/* Magnetic Hero CTA */}
              <div className="anim-fade-2 mt-8">
                <button
                  ref={ctaBtnRef}
                  type="button"
                  onPointerMove={handleCtaMouseMove}
                  onPointerLeave={handleCtaMouseLeave}
                  onClick={() => scrollToElement("cek-bukti")}
                  className="focus-ink group inline-flex h-[50px] cursor-pointer items-center gap-3 rounded-full bg-[#0F172A] px-7 text-[15px] font-semibold text-white shadow-[0_14px_30px_-14px_rgba(15,23,42,0.35)] transition-colors hover:bg-[#1E293B] active:scale-[0.98]"
                >
                  <span>Mulai Bedah Bukti</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
              </div>

              {/* Mobile Hero Portrait Preview (Tight 4:3 Crop) */}
              <div className="mt-8 overflow-hidden rounded-[20px] border border-[#0F172A]/10 shadow-sm lg:hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/hero-trustcheck.jpg"
                  alt="Pengguna memeriksa pesan sebelum transaksi"
                  className="aspect-[4/3] w-full object-cover object-[74%_25%]"
                />
              </div>
            </div>
          </div>

          {/* Seamless Curved Wave Transition into Band 2 (#0F172A) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 leading-none"
          >
            <svg
              viewBox="0 0 1440 84"
              fill="none"
              preserveAspectRatio="none"
              className="block h-[42px] w-full sm:h-[64px] lg:h-[82px]"
            >
              <path
                d="M0 84V34C270 80 570 4 910 38C1140 60 1320 46 1440 22V84H0Z"
                fill="#0F172A"
              />
            </svg>
          </div>
        </section>

        {/* =================================================================
            BAND 2 (DARK #0F172A BACKGROUND KEPT): Full Evidence Intake Form (#cek-bukti)
           ================================================================= */}
        <section
          ref={cekBuktiSectionRef}
          id="cek-bukti"
          className="scroll-mt-[84px] bg-[#0F172A] pb-20 pt-10 sm:pb-24 sm:pt-12"
        >
          <div className="mx-auto max-w-[920px] px-5 sm:px-8">
            <div className="text-center">
              <p className="text-[13px] font-semibold text-[#93C5FD]">
                Form Bedah Bukti Lengkap
              </p>
              <h2 className="mt-2 font-heading text-[30px] font-extrabold leading-[1.08] tracking-[-0.03em] text-white sm:text-[40px]">
                Tempel chat panjang atau unggah screenshot.
              </h2>
              <p className="mx-auto mt-3 max-w-[540px] text-[15.5px] leading-relaxed text-white/75">
                Tanpa login. Data sensitif disamarkan deterministik sebelum
                dianalisis oleh AI Agent TrustCheck.
              </p>
            </div>

            <div>
              <form
                ref={cekBuktiCardRef}
                onSubmit={handleComposerSubmit}
                onDragOver={(e) => {
                  e.preventDefault();
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files?.[0];
                  if (file && file.type.startsWith("image/")) {
                    session.uploadScreenshot(file);
                  }
                }}
                className="relative mt-8 overflow-hidden rounded-[20px] border border-[#0F172A]/12 bg-white shadow-[0_16px_36px_-24px_rgba(15,23,42,0.16)] transition-colors focus-within:border-[#2554D7] will-change-transform"
              >
                {session.isStreaming && (
                  <div
                    aria-hidden="true"
                    className="scan-beam pointer-events-none absolute inset-x-0 top-0 z-20 h-20 bg-gradient-to-b from-[#2554D7]/0 via-[#2554D7]/10 to-[#2554D7]/0"
                  />
                )}
                {/* Mode Tabs with Smooth Sliding Ink Bar */}
                <div
                  role="tablist"
                  aria-label="Jenis bukti yang diperiksa"
                  className="relative flex overflow-x-auto border-b border-[#E2E8F0] px-2"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0 h-[2.5px] rounded-full bg-[#0F172A] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                    style={{
                      left: `${tabIndicator.left + 12}px`,
                      width: `${Math.max(0, tabIndicator.width - 24)}px`,
                    }}
                  />
                  {INPUT_TABS.map((tab, idx) => {
                    const active = session.inputType === tab.id;
                    return (
                      <button
                        key={tab.id}
                        ref={(el) => {
                          tabRefs.current[idx] = el;
                        }}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => session.setInputType(tab.id)}
                        className={`relative min-h-[46px] shrink-0 cursor-pointer whitespace-nowrap px-4 text-[13.5px] font-semibold transition-colors ${
                          active
                            ? "text-[#0F172A]"
                            : "text-[#64748B] hover:text-[#0F172A]"
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

              {/* Textarea */}
              <div className="p-4 sm:p-5">
                <textarea
                  rows={5}
                  value={session.inputText}
                  onChange={(e) => session.setInputText(e.target.value)}
                  onPaste={(e) => {
                    const items = e.clipboardData?.items;
                    if (!items) return;
                    for (const item of items) {
                      if (item.type.startsWith("image/")) {
                        const file = item.getAsFile();
                        if (file) {
                          session.uploadScreenshot(file);
                          break;
                        }
                      }
                    }
                  }}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                      e.preventDefault();
                      if (session.inputText.trim() || session.screenshotFile) {
                        void session.runCheck();
                        scrollToElement("hasil-bedah");
                      }
                    }
                  }}
                  placeholder={activeTabMeta.placeholder}
                  className="w-full resize-y bg-transparent text-[15px] leading-relaxed text-[#0F172A] placeholder:text-[#64748B] focus:outline-none"
                />

                {/* Blurred Screenshot Envelope */}
                {session.screenshotFile && session.screenshotUrl && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-[#EEF2F7] p-3">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 overflow-hidden rounded-[10px] border border-[#0F172A]/10 bg-white">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={session.screenshotUrl}
                          alt="Pratinjau screenshot"
                          className={`h-full w-full object-cover transition-all ${
                            revealEnvelope ? "" : "blur-md scale-110"
                          }`}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-mono text-[12px] font-semibold text-[#0F172A]">
                          {session.screenshotFile.name}
                        </p>
                        <p className="font-mono text-[11px] text-[#64748B]">
                          {(session.screenshotFile.size / 1024).toFixed(0)} KB ·
                          Amplop privasi {revealEnvelope ? "terbuka" : "buram"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setRevealEnvelope((v) => !v)}
                        className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-full bg-white px-3 text-[12px] font-semibold text-[#0F172A] hover:bg-[#E2E8F0]"
                      >
                        {revealEnvelope ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                        <span>{revealEnvelope ? "Tutup" : "Lihat"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={session.removeScreenshot}
                        className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-full bg-white px-3 text-[12px] font-semibold text-[#C81E1E] hover:bg-[#FEF2F2]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </div>
                )}

                {session.screenshotError && (
                  <p className="mt-2 font-mono text-[12px] font-medium text-[#C81E1E]">
                    {session.screenshotError}
                  </p>
                )}
              </div>

              {/* Action Footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3.5 sm:px-5">
                <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-medium text-[#334155]">
                  <input
                    type="checkbox"
                    checked={session.emergencyChecked}
                    onChange={(e) => handleEmergencyChange(e.target.checked)}
                    className="h-4 w-4 accent-[#C81E1E]"
                  />
                  <span>Sudah terlanjur klik / transfer (Mode Darurat)</span>
                </label>

                <div className="flex items-center gap-2">
                  <input
                    ref={formFileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => formFileRef.current?.click()}
                    className="focus-ink inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-full bg-[#EEF2F7] px-4 text-[13px] font-semibold text-[#0F172A] transition-colors hover:bg-[#E2E8F0]"
                  >
                    <ImagePlus className="h-4 w-4" />
                    <span>Unggah Gambar</span>
                  </button>
                  <button
                    type="submit"
                    disabled={
                      session.isStreaming ||
                      (!session.inputText.trim() && !session.screenshotFile)
                    }
                    className="focus-ink inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full bg-[#0F172A] px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#1E293B] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {session.isStreaming ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : null}
                    <span>
                      {session.isStreaming ? "Membedah..." : "Bedah Bukti"}
                    </span>
                    {!session.isStreaming && <ArrowRight className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              </form>
            </div>
          </div>
        </section>

        {/* =================================================================
            BAND 3: Progressive Forensic Verdict & Anatomy
            Opens cleanly right below #cek-bukti when user submits a check!
           ================================================================= */}
        {session.hasActiveAnalysis && (
          <section
            id="hasil-bedah"
            className="scroll-mt-[84px] border-b border-[#E2E8F0] bg-[#EEF2F7]/70 py-14"
          >
            <div className="mx-auto max-w-[1240px] px-5 sm:px-8 space-y-6">
              <VerdictMonolith
                analysis={session.analysis}
                isStreaming={session.isStreaming}
                onSubmitClarification={session.submitClarification}
                onResetCheck={handleReset}
              />
              <EvidenceAnatomyCard
                analysis={session.analysis}
                isStreaming={session.isStreaming}
              />
            </div>
          </section>
        )}

        {/* =================================================================
            BAND 4: Editorial Cara Kerja (Clean Sans Typography)
           ================================================================= */}
        <section
          ref={caraKerjaRef}
          id="cara-kerja"
          className="border-t border-[#E2E8F0] bg-[#F7F9FC] pb-24 pt-16 sm:pb-32 sm:pt-24"
        >
          <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
            <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-14">
              <div className="lg:col-span-6">
                <div className="flex items-center gap-2.5">
                  <span
                    className="inline-block h-[2px] w-5 rounded-full bg-[#2554D7]"
                    aria-hidden="true"
                  />
                  <span className="text-[13px] font-semibold text-[#2554D7]">
                    Cara Kerja Verifikasi
                  </span>
                </div>

                <h2 className="mt-3.5 font-heading text-[28px] font-extrabold leading-[1.1] tracking-[-0.03em] text-[#0F172A] sm:text-[36px]">
                  Tiga langkah membedah bukti sebelum kamu transfer.
                </h2>

                <p className="mt-3 max-w-[48ch] text-[15px] leading-[1.6] text-[#334155]">
                  Dirancang untuk memberi jeda jernih di saat mendesak — tanpa
                  syarat login dan tanpa mengubah indikasi awal menjadi vonis
                  hukum.
                </p>

                <div className="relative mt-8 pl-4">
                  <div
                    aria-hidden="true"
                    className="absolute bottom-4 left-0 top-4 w-[2px] rounded-full bg-[#E2E8F0]"
                  >
                    <div
                      ref={caraKerjaLineRef}
                      className="h-full w-full origin-top rounded-full bg-[#2554D7] will-change-transform"
                    />
                  </div>
                  <ol className="space-y-4">
                  {[
                    {
                      index: "01",
                      title: "Tempel bukti apa adanya",
                      tag: "Tanpa Login · Maks. 3 MB",
                      description:
                        "Salin chat WA, tautan mencurigakan, rekening, atau screenshot. Data sensitif langsung disamarkan sebelum diproses.",
                    },
                    {
                      index: "02",
                      title: "AI Agent membedah adaptif",
                      tag: "Defang URL · Risk Floor ≥ 75",
                      description:
                        "Dibekali skill khusus TrustCheck: menguji redirect tautan, mendeteksi kontradiksi CS palsu, mencocokkan pola modus, hingga bertanya balik jika konteks kurang.",
                    },
                    {
                      index: "03",
                      title: "Keputusan & penyelamatan cepat",
                      tag: "Skrip Balas · IASC OJK 157",
                      description:
                        "Skor risiko transparan, skrip balasan aman, protokol darurat 5 menit per bank, hingga lapor moderator.",
                    },
                  ].map((step, idx) => (
                    <RevealBlock key={step.index} delayMs={idx * 85}>
                      <li className="flex items-start gap-4 rounded-[20px] border border-[#0F172A]/8 bg-white p-5 shadow-[0_10px_28px_-18px_rgba(15,23,42,0.14)] transition-transform duration-300 hover:-translate-y-0.5">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#0F172A] font-heading text-[14px] font-extrabold text-white tabular">
                          {step.index}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="font-heading text-[17.5px] font-extrabold leading-[1.3] tracking-[-0.015em] text-[#0F172A]">
                              {step.title}
                            </h3>
                            <span className="rounded-full bg-[#EEF2F7] px-2.5 py-0.5 text-[11px] font-semibold text-[#334155]">
                              {step.tag}
                            </span>
                          </div>
                          <p className="mt-1.5 text-[14px] leading-[1.6] text-[#475569]">
                            {step.description}
                          </p>
                        </div>
                      </li>
                    </RevealBlock>
                  ))}
                  </ol>
                </div>
              </div>

              <div className="flex flex-col gap-10 lg:col-span-6 lg:pt-4">
                <div ref={photo1ParallaxRef} className="will-change-transform">
                  <figure className="w-full sm:w-[84%]">
                    <div className="rounded-[22px] border border-[#0F172A]/8 bg-white p-2.5 shadow-[0_26px_54px_-20px_rgba(15,23,42,0.22),0_6px_18px_-6px_rgba(15,23,42,0.08)]">
                      <CurtainPhoto
                        src="/polaroid-phishing.jpg"
                        alt="Ilustrasi ponsel dan kartu bank untuk modus phishing tautan dan transfer rekening"
                        className="aspect-[16/10] w-full object-cover object-center"
                      />
                      <figcaption className="flex items-center justify-between gap-3 px-2 pb-1 pt-3 text-[12.5px] font-semibold text-[#334155]">
                        <span>Modus · Phishing &amp; Rekening</span>
                        <span className="text-[#64748B] tabular">01 / Bukti</span>
                      </figcaption>
                    </div>
                  </figure>
                </div>

                <div ref={photo2ParallaxRef} className="relative z-10 will-change-transform">
                  <figure className="w-full sm:ml-auto sm:w-[84%]">
                    <div className="rounded-[22px] border border-[#0F172A]/8 bg-white p-2.5 shadow-[0_28px_60px_-20px_rgba(15,23,42,0.26),0_8px_20px_-6px_rgba(15,23,42,0.09)]">
                      <CurtainPhoto
                        src="/polaroid-apk.jpg"
                        alt="Ilustrasi paket kurir dan ponsel untuk modus kiriman file .apk palsu"
                        delayMs={120}
                        className="aspect-[16/10] w-full object-cover object-[50%_62%]"
                      />
                      <figcaption className="flex items-center justify-between gap-3 px-2 pb-1 pt-3 text-[12.5px] font-semibold text-[#334155]">
                        <span>Modus · Paket &amp; File .APK</span>
                        <span className="text-[#64748B] tabular">02 / Bukti</span>
                      </figcaption>
                    </div>
                  </figure>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================================
            BAND 5 (DISTINCT SLATE-MIST BAND): 3 Real Threat Showcase Cards
           ================================================================= */}
        <section
          ref={threatSectionRef}
          className="overflow-hidden border-y border-[#CBD5E1] bg-[#E2E8F0] py-20 text-[#0F172A] sm:py-24"
        >
          <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h2 className="font-heading text-[32px] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#0F172A] sm:text-[42px]">
                  Terhindar sebelum klik.
                </h2>
                <p className="mt-2.5 max-w-[540px] text-[15.5px] text-[#334155]">
                  Tiga pola jebakan transaksi paling sering yang langsung
                  dibedah AI Agent sebelum dana atau data berpindah.
                </p>
              </div>
              {session.statsSummary && (
                <p className="text-[13px] font-medium text-[#64748B] tabular">
                  {session.statsSummary.publishedCount} laporan terpublikasi ·{" "}
                  {session.statsSummary.patternsCount} pola modus aktif
                </p>
              )}
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {THREAT_CARDS.map((card) => (
                <div key={card.id} data-threat-card className="will-change-transform">
                  <TiltThreatCard tiltClass={card.tilt}>
                  <div className="relative aspect-[16/10] overflow-hidden rounded-[14px] bg-[#E2E8F0] ring-1 ring-inset ring-black/6">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={card.image}
                      alt={card.alt}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="px-1.5 pb-1.5 pt-3.5">
                    <p className="text-[12.5px] font-semibold text-[#2554D7]">
                      {card.tag}
                    </p>
                    <p className="mt-1 font-heading text-[19px] font-extrabold tracking-[-0.02em] text-[#0F172A]">
                      {card.title}
                    </p>
                    <p className="mt-1 text-[13.5px] leading-relaxed text-[#475569]">
                      {card.desc}
                    </p>
                  </div>
                  </TiltThreatCard>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* =================================================================
            BAND 6 (FROM V1 BENTO ON #F7F9FC BACKGROUND): Transparansi & aksi penyelamatan
           ================================================================= */}
        <section
          ref={bentoSectionRef}
          id="bento-aksi"
          className="scroll-mt-[84px] bg-[#F7F9FC] py-20 sm:py-24"
        >
          <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
            <h2 className="font-heading text-[32px] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#0F172A] sm:text-[42px]">
              Transparansi &amp; aksi penyelamatan
            </h2>
            <p className="mt-2.5 max-w-[540px] text-[15.5px] leading-[1.6] text-[#64748B]">
              Lihat bagaimana AI Agent TrustCheck menjalankan skill forensiknya
              langkah demi langkah, lalu tentukan tindakan akhir di tanganmu.
            </p>

            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
              {/* LEFT TALL DARK CARD: Rencana & Jejak AI Agent */}
              <div
                data-bento-card
                className="flex flex-col justify-between rounded-[28px] bg-[#0F172A] p-6 text-white shadow-sm sm:p-8 lg:col-span-6"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-white/12 px-3.5 py-1 text-[12px] font-semibold text-white">
                      {session.analysis.analysisMode === "fallback_deterministic"
                        ? "Fallback Deterministik"
                        : "SSE · AI Agent"}
                    </span>
                    {session.isStreaming && (
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#93C5FD]">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Streaming langkah...</span>
                      </span>
                    )}
                  </div>

                  <h3 className="mt-4 font-heading text-[24px] font-extrabold tracking-[-0.02em]">
                    Rencana &amp; Jejak AI Agent
                  </h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-white/75">
                    {session.analysis.agentReasoning}
                  </p>

                  {session.analysis.toolTrace.length > 0 ? (
                    <ol className="mt-5 space-y-2.5">
                      {session.analysis.toolTrace
                        .slice(
                          0,
                          session.isStreaming
                            ? session.visibleTraceCount || session.analysis.toolTrace.length
                            : session.analysis.toolTrace.length,
                        )
                        .map((trace, idx) => {
                          const plan = session.analysis.agentPlan.find(
                            (p) => p.tool === trace.tool,
                          );
                          return (
                            <li
                              key={`${trace.tool}-${idx}`}
                              className="trace-item-enter rounded-[18px] border border-white/12 bg-white/6 p-3.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono text-[12px] font-semibold text-white">
                                  0{idx + 1} {trace.tool}()
                                </span>
                                <span className="font-mono text-[11px] text-white/70 tabular">
                                  {trace.status === "skipped"
                                    ? "dilewati"
                                    : trace.status === "waiting_human"
                                      ? "tunggu user"
                                      : `${trace.durationMs ?? 0}ms`}
                                </span>
                              </div>
                              {plan && (
                                <p className="mt-1 text-[13px] font-semibold text-white">
                                  {plan.label}
                                </p>
                              )}
                              <p className="mt-0.5 text-[12.5px] leading-relaxed text-white/75">
                                {trace.summary}
                              </p>
                            </li>
                          );
                        })}
                    </ol>
                  ) : (
                    <p className="mt-6 border-t border-white/12 pt-5 text-[14px] leading-relaxed text-white/60">
                      Belum ada bukti yang dibedah.{" "}
                      <button
                        type="button"
                        onClick={() => scrollToElement("cek-bukti")}
                        className="cursor-pointer font-semibold text-white underline decoration-white/35 underline-offset-4 hover:decoration-white"
                      >
                        Tempel bukti di atas
                      </button>{" "}
                      untuk melihat jejak eksekusi AI Agent secara langsung.
                    </p>
                  )}
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/12 pt-5">
                  <Link
                    href="/reports"
                    className="focus-ink inline-flex min-h-[42px] items-center gap-2 rounded-full bg-white px-5 text-[13px] font-bold text-[#0F172A] transition-colors hover:bg-[#EEF2F7]"
                  >
                    <span>Buka arsip laporan publik</span>
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0F172A] text-white">
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </Link>
                </div>
              </div>

              {/* RIGHT STACK: Human-in-the-Loop Blue Card + Penyelamatan Cepat Card */}
              <div data-bento-card className="flex flex-col gap-6 lg:col-span-6">
                {/* TOP COBALT CARD: Human-in-the-Loop */}
                <div className="rounded-[28px] bg-[#3B66D4] p-6 text-white shadow-sm sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-white px-3 py-1 text-[11.5px] font-bold text-[#3B66D4]">
                      Human-in-the-Loop
                    </span>
                    <span className="text-[12.5px] font-medium text-white/85">
                      Keputusan akhir di kamu
                    </span>
                  </div>

                  <h3 className="mt-3.5 font-heading text-[24px] font-extrabold tracking-[-0.02em]">
                    Laporkan atau tandai aman
                  </h3>

                  {session.reportState.status === "reported" ? (
                    <div className="mt-4 space-y-3 rounded-[20px] bg-white p-4 text-[#0F172A]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-[12px] font-bold text-[#2554D7]">
                          {session.reportState.reportCode}
                        </span>
                        <span className="rounded-full bg-[#EEF2F7] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#0F172A]">
                          {session.reportState.webhookDispatched
                            ? `Webhook terkirim · ${session.reportState.webhookTime}`
                            : `Masuk antrean moderasi · ${session.reportState.webhookTime}`}
                        </span>
                      </div>
                      {session.reportState.draft && (
                        <pre className="max-h-32 overflow-y-auto whitespace-pre-wrap rounded-[12px] bg-[#F7F9FC] p-3 font-mono text-[11.5px] text-[#334155]">
                          {session.reportState.draft}
                        </pre>
                      )}
                      <div className="flex flex-wrap gap-2">
                        {session.reportState.draft && (
                          <button
                            type="button"
                            onClick={() =>
                              handleCopy(session.reportState.draft ?? "", "draft")
                            }
                            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full bg-[#0F172A] px-4 text-[12px] font-semibold text-white"
                          >
                            {copiedDraft ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            <span>{copiedDraft ? "Draf disalin" : "Salin Draf OJK"}</span>
                          </button>
                        )}
                        <Link
                          href="/moderation"
                          className="inline-flex min-h-[38px] items-center rounded-full bg-[#EEF2F7] px-4 text-[12px] font-semibold text-[#0F172A]"
                        >
                          Buka Moderasi →
                        </Link>
                      </div>
                    </div>
                  ) : session.reportState.status === "marked_safe" ? (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[18px] bg-white/14 p-4 text-[13.5px]">
                      <span>Sesi ditandai aman (false positive).</span>
                      <button
                        type="button"
                        onClick={session.undoMarkSafe}
                        className="cursor-pointer rounded-full bg-white px-3.5 py-1.5 text-[12px] font-semibold text-[#0F172A]"
                      >
                        Batalkan
                      </button>
                    </div>
                  ) : (
                    <div className="mt-4 space-y-3">
                      <input
                        type="text"
                        value={privateNote}
                        onChange={(e) => setPrivateNote(e.target.value)}
                        placeholder="Catatan privat untuk moderator (opsional)..."
                        className="focus-ink min-h-[44px] w-full rounded-full border border-white/25 bg-white px-4 text-[13.5px] text-[#0F172A] placeholder:text-[#64748B]"
                      />

                      {session.screenshotFile && (
                        <label className="flex cursor-pointer items-start gap-2.5 text-[12.5px] text-white/90">
                          <input
                            type="checkbox"
                            checked={optInScreenshot}
                            onChange={(e) => setOptInScreenshot(e.target.checked)}
                            className="mt-0.5 h-4 w-4 accent-[#0F172A]"
                          />
                          <span>
                            Sertakan screenshot ({session.screenshotFile.name}) ke
                            storage privat moderator saja
                          </span>
                        </label>
                      )}

                      {needLoginPrompt && session.demoRole === "guest" && (
                        <div className="rounded-[18px] bg-white p-3.5 text-[#0F172A]">
                          <p className="text-[12.5px] font-medium">
                            Melapor memerlukan akun agar tidak disalahgunakan.
                            Aktifkan akun demo 1-klik:
                          </p>
                          <div className="mt-2.5 flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                session.selectRole("demo_user");
                                setNeedLoginPrompt(false);
                              }}
                              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full bg-[#0F172A] px-4 text-[12px] font-semibold text-white"
                            >
                              <UserCheck className="h-3.5 w-3.5" />
                              <span>Masuk Demo User</span>
                            </button>
                            <Link
                              href="/login"
                              className="inline-flex min-h-[36px] items-center rounded-full bg-[#EEF2F7] px-3.5 text-[12px] font-semibold text-[#0F172A]"
                            >
                              Login →
                            </Link>
                          </div>
                        </div>
                      )}

                      {session.reportError && (
                        <p className="rounded-[14px] bg-white/15 px-3.5 py-2 text-[12.5px] font-medium text-white">
                          {session.reportError}
                        </p>
                      )}

                      <div className="flex flex-wrap gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={handleBentoReportClick}
                          disabled={
                            !session.hasActiveAnalysis ||
                            session.analysis.needsClarification ||
                            session.isStreaming ||
                            session.isSubmittingReport
                          }
                          className="focus-ink inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-white px-5 text-[13.5px] font-bold text-[#0F172A] transition-colors hover:bg-[#EEF2F7] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          {session.isSubmittingReport ? (
                            <Loader2 className="h-4 w-4 animate-spin text-[#3B66D4]" />
                          ) : (
                            <ShieldAlert className="h-4 w-4 text-[#3B66D4]" />
                          )}
                          <span>
                            {session.isSubmittingReport
                              ? "Mengirim..."
                              : "Laporkan ke Moderator"}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setNeedLoginPrompt(false);
                            void session.markSafe();
                          }}
                          disabled={!session.hasActiveAnalysis || session.isStreaming}
                          className="focus-ink inline-flex min-h-[44px] cursor-pointer items-center rounded-full border border-white/55 bg-white/14 px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-white/24 disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          Tandai Aman
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* BOTTOM MIST CARD: Penyelamatan Cepat */}
                <div className="flex flex-1 flex-col rounded-[28px] border border-[#0F172A]/10 bg-[#EEF2F7] p-6 text-[#0F172A] shadow-sm sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-heading text-[24px] font-extrabold tracking-[-0.02em]">
                        Penyelamatan cepat
                      </h3>
                      <p className="mt-1 text-[13px] text-[#64748B]">
                        Uji keaslian pengirim lewat skrip sopan, atau buka langkah
                        darurat.
                      </p>
                    </div>
                    <div className="inline-flex rounded-full bg-white p-1 shadow-xs">
                      <button
                        type="button"
                        onClick={() => setRescueTab("script")}
                        className={`min-h-[34px] cursor-pointer rounded-full px-3.5 text-[12px] font-bold transition-colors ${
                          rescueTab === "script"
                            ? "bg-[#0F172A] text-white"
                            : "text-[#64748B] hover:text-[#0F172A]"
                        }`}
                      >
                        Skrip Balas
                      </button>
                      <button
                        type="button"
                        onClick={() => setRescueTab("emergency")}
                        className={`min-h-[34px] cursor-pointer rounded-full px-3.5 text-[12px] font-bold transition-colors ${
                          rescueTab === "emergency"
                            ? "bg-[#C81E1E] text-white"
                            : "text-[#C81E1E] hover:bg-[#FEF2F2]"
                        }`}
                      >
                        Darurat 5 Mnt
                      </button>
                    </div>
                  </div>

                  {rescueTab === "script" ? (
                    <div className="mt-5 flex flex-1 flex-col justify-between gap-4">
                      <div className="rounded-[20px] border border-[#0F172A]/8 bg-white p-4 text-[14px] leading-relaxed text-[#0F172A]">
                        &ldquo;
                        {session.analysis.suggestedAction.verificationScript ||
                          "Halo, saya hanya bersedia melanjutkan transaksi atau verifikasi melalui aplikasi resmi."}
                        &rdquo;
                      </div>
                      <div>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(
                              session.analysis.suggestedAction.verificationScript ||
                                "",
                              "script",
                            )
                          }
                          className="focus-ink inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full bg-[#0F172A] px-5 text-[13px] font-semibold text-white hover:bg-[#1E293B]"
                        >
                          {copiedScript ? (
                            <Check className="h-4 w-4" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                          <span>
                            {copiedScript
                              ? "Skrip tersalin"
                              : "Salin Skrip Balasan"}
                          </span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-5 space-y-4">
                      <div className="flex flex-wrap gap-1.5">
                        {BANK_EMERGENCY_GUIDES.map((bank) => {
                          const active = selectedBank === bank.id;
                          return (
                            <button
                              key={bank.id}
                              type="button"
                              onClick={() => setSelectedBank(bank.id)}
                              className={`min-h-[34px] cursor-pointer rounded-full px-3.5 text-[12px] font-bold transition-colors ${
                                active
                                  ? "bg-[#0F172A] text-white"
                                  : "bg-white text-[#0F172A] hover:bg-[#E2E8F0]"
                              }`}
                            >
                              {bank.id}
                            </button>
                          );
                        })}
                      </div>

                      <div className="rounded-[18px] border border-[#0F172A]/8 bg-white p-4 text-[13px]">
                        <p className="flex items-center gap-2 font-bold text-[#0F172A]">
                          <PhoneCall className="h-4 w-4 text-[#C81E1E]" />
                          <span>
                            {activeBankGuide.name}: {activeBankGuide.hotline}
                          </span>
                        </p>
                        <p className="mt-1 text-[#64748B]">
                          {activeBankGuide.channelNote} ·{" "}
                          <span className="font-mono font-semibold text-[#0F172A]">
                            IASC OJK: iasc.ojk.go.id / 157
                          </span>
                        </p>
                      </div>

                      <ul className="space-y-2 text-[13px] text-[#0F172A]">
                        {activeBankGuide.steps.map((step, i) => {
                          const key = `${activeBankGuide.id}-${i}`;
                          const done = Boolean(checkedSteps[key]);
                          return (
                            <li key={key}>
                              <label className="flex cursor-pointer items-start gap-2.5">
                                <input
                                  type="checkbox"
                                  checked={done}
                                  onChange={() =>
                                    setCheckedSteps((prev) => ({
                                      ...prev,
                                      [key]: !prev[key],
                                    }))
                                  }
                                  className="mt-0.5 h-4 w-4 accent-[#0F172A]"
                                />
                                <span
                                  className={
                                    done ? "line-through text-[#64748B]" : ""
                                  }
                                >
                                  {step}
                                </span>
                              </label>
                            </li>
                          );
                        })}
                      </ul>

                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => void session.recordEmergency()}
                          className="focus-ink inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full bg-[#C81E1E] px-5 text-[13px] font-semibold text-white hover:bg-[#991B1B]"
                        >
                          Catat Aktivasi Darurat
                        </button>
                        {session.emergencyRecordedAt && (
                          <span className="font-mono text-[12px] text-[#64748B]">
                            Tercatat pukul {session.emergencyRecordedAt}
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

        {/* =================================================================
            BAND 7: Elevated Community Archive Banner Card
           ================================================================= */}
        <section className="bg-[#F7F9FC] pb-20 pt-2 sm:pb-24">
          <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
            <div className="flex flex-col items-start justify-between gap-6 rounded-[28px] border border-[#0F172A]/8 bg-white p-6 shadow-[0_18px_46px_-22px_rgba(15,23,42,0.14)] sm:flex-row sm:items-center sm:p-9">
              <div className="flex items-start gap-4 sm:items-center">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[16px] bg-[#EEF2F7]">
                  <TrustCheckLogoMark className="h-8 w-8" />
                </div>
                <div>
                  <h2 className="font-heading text-[22px] font-extrabold tracking-[-0.02em] text-[#0F172A] sm:text-[26px]">
                    Cek arsip laporan terverifikasi komunitas
                  </h2>
                  <p className="mt-1 text-[14.5px] text-[#64748B]">
                    Cari nomor atau domain tersamar tanpa mengekspos data
                    pribadi (HMAC-SHA256).
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <Link
                  href="/reports"
                  className="focus-ink inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#0F172A] px-5 text-[13.5px] font-semibold text-white hover:bg-[#1E293B]"
                >
                  <span>Arsip Laporan</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/privacy"
                  className="focus-ink inline-flex min-h-[44px] items-center rounded-full bg-[#EEF2F7] px-5 text-[13.5px] font-semibold text-[#0F172A] hover:bg-[#E2E8F0]"
                >
                  Privasi &amp; UU PDP
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <TrustCheckFooter />
    </div>
  );
}
