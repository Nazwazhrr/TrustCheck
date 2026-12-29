"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut, Menu, ShieldCheck, UserCheck, X } from "lucide-react";
import type { DemoRole } from "@/lib/trustcheck-demo";

interface TrustCheckNavbarProps {
  demoRole: DemoRole;
  onSelectRole: (role: DemoRole) => void;
  pendingModerationCount?: number;
}

const NAV_LINKS = [
  { href: "/", label: "Periksa" },
  { href: "/reports", label: "Laporan" },
  { href: "/history", label: "Riwayat" },
  { href: "/moderation", label: "Moderasi", showDot: true },
];

export function TrustCheckLogoMark({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M14 2.75L4.75 6.45V13.4C4.75 19.35 8.7 24.1 14 25.55C19.3 24.1 23.25 19.35 23.25 13.4V6.45L14 2.75Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <circle cx="14" cy="13.5" r="3.6" stroke="currentColor" strokeWidth="1.65" />
      <circle cx="14" cy="13.5" r="1.25" fill="currentColor" />
    </svg>
  );
}

export function TrustCheckNavbar({
  demoRole,
  onSelectRole,
  pendingModerationCount = 3,
}: TrustCheckNavbarProps) {
  const pathname = usePathname();
  const [demoMenuOpen, setDemoMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setDemoMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  return (
    <header className="anim-nav sticky top-0 z-40 h-[72px] w-full border-b border-[rgba(15,30,46,0.06)] bg-[#e9f0f3]/80 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1320px] items-center justify-between px-5 sm:px-8">
        {/* Brand Wordmark */}
        <Link
          href="/"
          className="focus-ink flex items-center gap-2.5 rounded-full py-1 pr-2 text-[#0f1e2e] transition-opacity hover:opacity-80"
        >
          <TrustCheckLogoMark className="h-[26px] w-[26px] text-[#0f1e2e]" />
          <span className="font-serif text-[25px] leading-none tracking-[-0.02em] text-[#0f1e2e]">
            TrustCheck
          </span>
        </Link>

        {/* Center Navigation (Desktop) */}
        <nav aria-label="Navigasi utama" className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`focus-ink relative inline-flex items-center gap-1.5 rounded-full px-1 py-1.5 text-[14px] transition-colors ${
                  active
                    ? "font-medium text-[#0f1e2e]"
                    : "font-normal text-[#526476] hover:text-[#0f1e2e]"
                }`}
              >
                <span>{item.label}</span>
                {item.showDot && pendingModerationCount > 0 && (
                  <span
                    className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#d92d20]/12 px-1 font-mono text-[10px] font-medium text-[#d92d20] tabular"
                    title={`${pendingModerationCount} antrean moderasi demo`}
                  >
                    {pendingModerationCount}
                  </span>
                )}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-1 -bottom-[1px] h-[1.5px] rounded-full bg-[#0f1e2e]"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right Action Pill + Mobile Burger */}
        <div className="flex items-center gap-2.5">
          <div ref={menuRef} className="relative">
            {demoRole === "guest" ? (
              <button
                type="button"
                onClick={() => setDemoMenuOpen((v) => !v)}
                aria-expanded={demoMenuOpen}
                className="focus-ink inline-flex h-[42px] cursor-pointer items-center gap-2 rounded-full bg-[#0f1e2e] px-5 text-[13.5px] font-medium text-white shadow-[0_8px_22px_-8px_rgba(15,30,46,0.45)] transition-all hover:bg-[#1a2e44] active:scale-[0.98]"
              >
                <span>Coba Demo</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    demoMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
            ) : (
              <div className="flex items-center gap-1.5 rounded-full border border-[#0f1e2e]/12 bg-white/90 py-1 pl-3 pr-1.5 shadow-sm">
                <button
                  type="button"
                  onClick={() => setDemoMenuOpen((v) => !v)}
                  className="focus-ink inline-flex cursor-pointer items-center gap-1.5 rounded-full text-[12.5px] font-medium text-[#0f1e2e]"
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      demoRole === "demo_moderator" ? "bg-[#d97706]" : "bg-[#15803d]"
                    }`}
                  />
                  <span>
                    {demoRole === "demo_moderator" ? "Demo Moderator" : "Demo User"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectRole("guest");
                    setDemoMenuOpen(false);
                  }}
                  title="Keluar sesi demo"
                  aria-label="Keluar sesi demo"
                  className="focus-ink inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#526476] transition-colors hover:bg-[#f5f7f9] hover:text-[#0f1e2e]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* Dropdown Menu */}
            {demoMenuOpen && (
              <div className="absolute right-0 mt-2.5 w-[272px] origin-top-right rounded-[22px] border border-[#0f1e2e]/10 bg-white/96 p-2 shadow-[0_24px_48px_-16px_rgba(15,30,46,0.20)] backdrop-blur-xl">
                <div className="px-3 pb-1.5 pt-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-[#526476]">
                  Akses 1-Klik Sandbox Demo
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSelectRole("demo_user");
                    setDemoMenuOpen(false);
                  }}
                  className="focus-ink flex w-full cursor-pointer items-start gap-2.5 rounded-[14px] px-3 py-2.5 text-left transition-colors hover:bg-[#f5f7f9]"
                >
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#15803d]/10 text-[#15803d]">
                    <UserCheck className="h-3.5 w-3.5" />
                  </span>
                  <span>
                    <span className="block text-[13.5px] font-medium text-[#0f1e2e]">
                      Masuk Demo User
                    </span>
                    <span className="block text-[12px] text-[#526476]">
                      Bisa lapor ke moderator, kirim Webhook & lihat Riwayat
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onSelectRole("demo_moderator");
                    setDemoMenuOpen(false);
                  }}
                  className="focus-ink mt-0.5 flex w-full cursor-pointer items-start gap-2.5 rounded-[14px] px-3 py-2.5 text-left transition-colors hover:bg-[#f5f7f9]"
                >
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#d97706]/12 text-[#d97706]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                  </span>
                  <span>
                    <span className="block text-[13.5px] font-medium text-[#0f1e2e]">
                      Masuk Demo Moderator
                    </span>
                    <span className="block text-[12px] text-[#526476]">
                      Akses /moderation terisolasi khusus data sandbox demo
                    </span>
                  </span>
                </button>

                <div className="my-1.5 h-px bg-[#0f1e2e]/8" />

                <Link
                  href="/login"
                  onClick={() => setDemoMenuOpen(false)}
                  className="focus-ink flex w-full items-center justify-between rounded-[14px] px-3 py-2 text-[13px] font-medium text-[#0f1e2e] transition-colors hover:bg-[#f5f7f9]"
                >
                  <span>Login / Daftar Akun</span>
                  <span className="text-[#526476]">→</span>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Trigger (≥44px tap target) */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? "Tutup navigasi" : "Buka navigasi"}
            className="focus-ink inline-flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-full border border-[#0f1e2e]/10 bg-white/80 text-[#0f1e2e] md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Frosted Drawer */}
      {mobileMenuOpen && (
        <div className="border-b border-[#0f1e2e]/10 bg-white/95 px-5 pb-5 pt-3 shadow-[0_20px_40px_-16px_rgba(15,30,46,0.16)] backdrop-blur-xl md:hidden">
          <nav className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex min-h-[44px] items-center justify-between rounded-[14px] px-3.5 text-[15px] ${
                    active
                      ? "bg-[#f5f7f9] font-medium text-[#0f1e2e]"
                      : "text-[#526476] hover:bg-[#f5f7f9]"
                  }`}
                >
                  <span>{item.label}</span>
                  {item.showDot && pendingModerationCount > 0 && (
                    <span className="rounded-full bg-[#d92d20]/12 px-2 py-0.5 font-mono text-[11px] font-medium text-[#d92d20]">
                      {pendingModerationCount} antrean
                    </span>
                  )}
                </Link>
              );
            })}
            <Link
              href="/privacy"
              onClick={() => setMobileMenuOpen(false)}
              className="flex min-h-[44px] items-center rounded-[14px] px-3.5 text-[14px] text-[#526476] hover:bg-[#f5f7f9]"
            >
              Privasi & Batasan Sistem
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
