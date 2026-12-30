"use client";

import { useRef } from "react";
import { ArrowRight, ImagePlus } from "lucide-react";
import { DEMO_PRESETS, type DemoPreset } from "@/lib/trustcheck-demo";

interface SpotKatHeroProps {
  quickQuery: string;
  onQuickQueryChange: (val: string) => void;
  onQuickSubmit: (query: string) => void;
  onSelectPreset: (preset: DemoPreset) => void;
  onUploadScreenshot: (file: File) => void;
  activePresetId: string | null;
}

export function SpotKatHero({
  quickQuery,
  onQuickQueryChange,
  onQuickSubmit,
  onSelectPreset,
  onUploadScreenshot,
  activePresetId,
}: SpotKatHeroProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  return (
    <section className="relative overflow-hidden bg-[#f8fafc] pb-20 pt-8 sm:pb-28 sm:pt-12 lg:min-h-[calc(100svh-76px)] lg:pb-32 lg:pt-16">
      {/* Right-aligned daylight photography fading smoothly into Warm Cream #F8FAFC on the left */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden lg:block"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/hero-trustcheck.jpg"
          alt=""
          className="h-full w-full object-cover object-right"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, #f8fafc 0%, #f8fafc 36%, rgba(248,250,252,0.90) 49%, rgba(248,250,252,0.22) 72%, rgba(248,250,252,0) 100%)",
          }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-[1280px] px-5 sm:px-10">
        <div className="max-w-[580px]">
          <h1 className="anim-fade-1 font-heading text-[clamp(40px,5vw,68px)] font-extrabold leading-[1.03] tracking-[-0.035em] text-[#1e293b]">
            Ragu mau transfer?
            <br />
            Bedah dulu sebelum
            <br />
            uang pindah.
          </h1>

          <p className="anim-fade-2 mt-5 max-w-[490px] text-[16px] leading-[1.62] text-[#64748b] sm:text-[17px]">
            Tempel chat WhatsApp, tautan <span className="font-mono text-[14.5px] text-[#1e293b]">.apk</span>, screenshot, atau rekening —
            AI Agent TrustCheck memeriksa risikonya bersama kamu sebelum kamu klik.
          </p>

          {/* Pill Input Bar */}
          <form onSubmit={handleFormSubmit} className="anim-fade-2 mt-7 max-w-[520px]">
            <div className="flex items-center gap-1.5 rounded-full border border-[#1e293b]/12 bg-white p-1.5 pl-2.5 shadow-[0_14px_34px_-14px_rgba(30,41,59,0.18)]">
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
                className="focus-ink inline-flex h-[44px] w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full text-[#64748b] transition-colors hover:bg-[#e8eef5]/60 hover:text-[#1e293b]"
              >
                <ImagePlus className="h-[19px] w-[19px]" />
              </button>

              <input
                type="text"
                value={quickQuery}
                onChange={(e) => onQuickQueryChange(e.target.value)}
                placeholder="Tempel chat WA, link, atau rekening..."
                aria-label="Tempel chat WA, link, atau rekening"
                className="min-w-0 flex-1 bg-transparent py-2.5 pr-1 text-[14.5px] text-[#1e293b] placeholder:text-[#64748b] focus:outline-none"
              />

              <button
                type="submit"
                className="focus-ink group inline-flex h-[44px] shrink-0 cursor-pointer items-center gap-2 rounded-full bg-[#1e293b] py-1.5 pl-5 pr-2 text-[14px] font-semibold text-white transition-all hover:bg-[#334155] active:scale-[0.98]"
              >
                <span>Bedah</span>
                <span className="flex h-[30px] w-[30px] items-center justify-center rounded-full bg-white/16 text-white transition-transform duration-200 group-hover:translate-x-0.5">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </button>
            </div>
          </form>

          {/* 4 Quick Demo Case Pills */}
          <div className="anim-fade-2 mt-4 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-[12.5px] font-medium text-[#64748b]">
              Coba kasus:
            </span>
            {DEMO_PRESETS.map((preset) => {
              const active = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectPreset(preset)}
                  className={`focus-ink inline-flex min-h-[36px] cursor-pointer items-center rounded-full px-3.5 text-[12.5px] font-semibold transition-all ${
                    active
                      ? "bg-[#1e293b] text-white"
                      : "bg-[#e8eef5] text-[#1e293b] hover:bg-[#d9e3f0]"
                  }`}
                >
                  {preset.chipLabel}
                </button>
              );
            })}
          </div>

          {/* Mobile Hero Photo Preview */}
          <div className="mt-8 overflow-hidden rounded-[24px] border border-[#1e293b]/8 shadow-md lg:hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/hero-trustcheck.jpg"
              alt="Pengguna memeriksa pesan sebelum transaksi"
              className="aspect-[16/10] w-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Organic Curved Deep-Navy Wave Divider (#1E293B) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -bottom-px z-10 w-full leading-none"
      >
        <svg
          viewBox="0 0 1440 76"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
          className="h-[42px] w-full sm:h-[64px]"
        >
          <path
            d="M0 44C260 4 540 2 840 28C1110 51 1295 45 1440 22V76H0V44Z"
            fill="#1e293b"
          />
        </svg>
      </div>
    </section>
  );
}
