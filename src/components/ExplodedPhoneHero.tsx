"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight, ImagePlus } from "lucide-react";
import { DEMO_PRESETS, type DemoPreset } from "@/lib/trustcheck-demo";

interface ExplodedPhoneHeroProps {
  quickQuery: string;
  onQuickQueryChange: (val: string) => void;
  onQuickSubmit: (query: string) => void;
  onSelectPreset: (preset: DemoPreset) => void;
  onUploadScreenshot: (file: File) => void;
  activePresetId: string | null;
}

export function ExplodedPhoneHero({
  quickQuery,
  onQuickQueryChange,
  onQuickSubmit,
  onSelectPreset,
  onUploadScreenshot,
  activePresetId,
}: ExplodedPhoneHeroProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [canHover, setCanHover] = useState(false);

  useEffect(() => {
    const hoverQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setCanHover(hoverQuery.matches && !reduceMotion.matches);
    update();
    hoverQuery.addEventListener("change", update);
    reduceMotion.addEventListener("change", update);
    return () => {
      hoverQuery.removeEventListener("change", update);
      reduceMotion.removeEventListener("change", update);
    };
  }, []);

  function handlePointerMove(e: React.PointerEvent<HTMLElement>) {
    if (!canHover || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setParallax({
      x: Math.max(-8, Math.min(8, nx * 7)),
      y: Math.max(-7, Math.min(7, ny * 6)),
    });
  }

  function handlePointerLeave() {
    setParallax({ x: 0, y: 0 });
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    onQuickSubmit(quickQuery);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      onUploadScreenshot(file);
    }
    e.target.value = "";
  }

  function scrollToWorkbench() {
    const el = document.getElementById("meja-forensik");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <section
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="ceramic-hero-bg relative overflow-x-clip pb-8 pt-6 sm:pb-10 lg:pb-12 lg:pt-2"
    >
      <div className="mx-auto flex max-w-[1320px] flex-col justify-between px-5 sm:px-8 lg:min-h-[calc(100svh-86px)]">
        {/* Main 2-Column Editorial Hero Grid */}
        <div className="my-auto grid grid-cols-1 items-center gap-8 py-4 lg:grid-cols-12 lg:gap-6 lg:py-6">
          {/* Left Column (5 cols): Editorial Serif Headline + Frosted Input Pill + Subtle Demo Micro-Chips */}
          <div className="z-10 flex flex-col items-start lg:col-span-5">
            <h1 className="anim-blur-rise font-serif text-[clamp(44px,5.3vw,76px)] leading-[0.98] tracking-[-0.03em] text-[#0f1e2e]">
              Begini cara jebakan
              <br />
              itu bersembunyi.
            </h1>

            <p className="anim-fade-1 mt-5 max-w-[430px] text-[15.5px] leading-[1.58] text-[#526476] sm:text-[16.5px]">
              Tempel chat WA, tautan .apk, screenshot, atau rekening — AI Agent
              membedahnya sebelum kamu klik.
            </p>

            {/* Signature Frosted Quick Input Pill */}
            <form
              onSubmit={handleFormSubmit}
              className="anim-fade-2 mt-7 w-full max-w-[480px]"
            >
              <div className="flex items-center gap-1.5 rounded-full border border-white/95 bg-white/92 p-1.5 pl-2.5 shadow-[0_18px_40px_-14px_rgba(15,30,46,0.16),0_1px_2px_rgba(15,30,46,0.04)] backdrop-blur-md transition-shadow focus-within:shadow-[0_20px_44px_-12px_rgba(15,30,46,0.22),0_0_0_2px_rgba(15,30,46,0.10)]">
                {/* Hidden File Input for Screenshot Upload */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                  aria-label="Unggah screenshot bukti maksimal 3 MB"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Unggah screenshot bukti (JPG/PNG/WEBP, maks 3 MB)"
                  aria-label="Unggah screenshot bukti"
                  className="focus-ink inline-flex h-[44px] w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full text-[#526476] transition-colors hover:bg-[#f1f5f8] hover:text-[#0f1e2e]"
                >
                  <ImagePlus className="h-[19px] w-[19px]" strokeWidth={1.75} />
                </button>

                <input
                  type="text"
                  value={quickQuery}
                  onChange={(e) => onQuickQueryChange(e.target.value)}
                  placeholder="Tempel pesan WA, link, atau rekening..."
                  aria-label="Tempel pesan WA, link, atau rekening"
                  className="min-w-0 flex-1 bg-transparent py-2.5 pr-1 text-[14.5px] text-[#0f1e2e] placeholder:text-[#7a8b9c] focus:outline-none"
                />

                <button
                  type="submit"
                  className="focus-ink group inline-flex h-[44px] shrink-0 cursor-pointer items-center gap-2 rounded-full bg-[#0f1e2e] py-1.5 pl-4 pr-1.5 text-[14px] font-medium text-white shadow-[0_6px_16px_-6px_rgba(15,30,46,0.45)] transition-all hover:bg-[#1a2e44] active:scale-[0.98]"
                >
                  <span>Bedah</span>
                  <span className="flex h-[32px] w-[32px] items-center justify-center rounded-full bg-white text-[#0f1e2e] transition-transform duration-200 group-hover:translate-x-[1px] group-hover:-translate-y-[1px]">
                    <ArrowUpRight className="h-4 w-4" strokeWidth={2.2} />
                  </span>
                </button>
              </div>
            </form>

            {/* Understated 1-Click Demo Micro-Chips */}
            <div className="anim-fade-3 mt-4 flex flex-wrap items-center gap-2">
              <span className="mr-0.5 text-[12px] text-[#526476]">Coba kasus:</span>
              {DEMO_PRESETS.map((preset) => {
                const isSelected = activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectPreset(preset)}
                    className={`focus-ink inline-flex min-h-[34px] cursor-pointer items-center rounded-full border px-3 py-1 text-[12.5px] transition-all ${
                      isSelected
                        ? "border-[#0f1e2e]/25 bg-[#0f1e2e] text-white"
                        : "border-[#0f1e2e]/10 bg-white/65 text-[#334658] hover:border-[#0f1e2e]/25 hover:bg-white hover:text-[#0f1e2e]"
                    }`}
                  >
                    {preset.chipLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column (7 cols — Pendekatan C): Exploded 4-Layer Smartphone + Crisp Open-Air Pointer Callouts */}
          <div
            ref={stageRef}
            className="anim-settle-zoom relative flex items-center justify-center lg:col-span-7 lg:justify-end"
          >
            <div
              className="relative w-full max-w-[540px] lg:max-w-[650px]"
              style={{
                transform: `translate3d(${parallax.x}px, ${parallax.y}px, 0)`,
                transition: "transform 280ms cubic-bezier(0.16, 1, 0.3, 1)",
              }}
            >
              {/* Main Exploded 4-Layer Physical Device */}
              <div className="relative mx-auto w-[86%] sm:w-[78%] lg:ml-4 lg:mr-auto lg:w-[76%]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/hero-exploded-phone.png"
                  alt="Ilustrasi forensik ponsel terbelah 4 lapis: layar notifikasi paket palsu, kail phishing merah, dan chip .APK tersembunyi"
                  width={540}
                  height={548}
                  className="pointer-events-none h-auto w-full select-none object-contain"
                />
              </div>

              {/* Crisp Open-Air HTML/SVG Pointer Callout 01 & 02 (Desktop / Tablet sm+) */}
              <svg
                viewBox="0 0 650 560"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 hidden h-full w-full sm:block"
              >
                {/* Callout 01 line -> Top Glass Screen Message */}
                <circle cx="426" cy="106" r="2.75" fill="#0F1E2E" />
                <polyline
                  points="426,106 462,140 494,140"
                  stroke="#0F1E2E"
                  strokeOpacity="0.68"
                  strokeWidth="1.15"
                  fill="none"
                />

                {/* Callout 02 line -> Hidden .APK Microchip & Hook Layer */}
                <circle cx="436" cy="212" r="2.75" fill="#D92D20" />
                <polyline
                  points="436,212 468,246 494,246"
                  stroke="#0F1E2E"
                  strokeOpacity="0.68"
                  strokeWidth="1.15"
                  fill="none"
                />
              </svg>

              {/* Callout 01 Label */}
              <div className="pointer-events-none absolute left-[77.2%] top-[23.4%] hidden sm:block">
                <p className="whitespace-nowrap text-[12.5px] font-medium tracking-[-0.01em] text-[#0f1e2e] lg:text-[13px]">
                  <span className="font-mono text-[11.5px] text-[#526476]">01</span>
                  <span className="mx-1 text-[#526476]">·</span>
                  Pesan pancingan
                </p>
              </div>

              {/* Callout 02 Label */}
              <div className="pointer-events-none absolute left-[77.2%] top-[42.2%] hidden max-w-[148px] sm:block">
                <p className="text-[12.5px] font-medium leading-[1.35] tracking-[-0.01em] text-[#0f1e2e] lg:text-[13px]">
                  <span className="font-mono text-[11.5px] text-[#d92d20]">02</span>
                  <span className="mx-1 text-[#526476]">·</span>
                  Jebakan <span className="font-mono text-[12px]">.apk</span> tersembunyi
                </p>
              </div>

              {/* Compact Mobile Legend (Only < sm so zero clipping on 390px) */}
              <div className="mt-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 sm:hidden">
                <span className="inline-flex items-center gap-1.5 text-[12px] text-[#0f1e2e]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#0f1e2e]" />
                  <span className="font-mono text-[11px] text-[#526476]">01</span>
                  Pesan pancingan
                </span>
                <span className="inline-flex items-center gap-1.5 text-[12px] text-[#0f1e2e]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#d92d20]" />
                  <span className="font-mono text-[11px] text-[#d92d20]">02</span>
                  Jebakan .apk tersembunyi
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Quiet Meta Bar */}
        <div className="flex flex-col items-start justify-between gap-2 border-t border-[#0f1e2e]/6 pt-4 text-[12.5px] text-[#526476] sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={scrollToWorkbench}
            className="focus-ink inline-flex cursor-pointer items-center gap-1.5 rounded-full py-1 text-[#334658] transition-colors hover:text-[#0f1e2e]"
          >
            <span>Gulir untuk membedah tiap lapisan</span>
            <ArrowDown className="h-3.5 w-3.5" />
          </button>

          <p className="font-mono text-[11.5px] tracking-[-0.01em] text-[#526476]">
            Indikasi risiko awal · Data sintetis
          </p>
        </div>
      </div>
    </section>
  );
}
