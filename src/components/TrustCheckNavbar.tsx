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

export function TrustCheckLogoMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M16 3C9.925 3 5 7.925 5 14c0 7.1 9.25 14.3 10.35 15.12a1.1 1.1 0 0 0 1.3 0C17.75 28.3 27 21.1 27 14c0-6.075-4.925-11-11-11Z"
        fill="#1e293b"
      />
      <path
        d="M16 8.5L11 10.7v3.6c0 3.25 2.13 6.08 5 6.95 2.87-.87 5-3.7 5-6.95v-3.6L16 8.5Z"
        fill="#F8FAFC"
      />
      <circle cx="16" cy="14.2" r="2.1" fill="#1e293b" />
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
    <header className="sticky top-0 z-40 h-[76px] w-full bg-[#f8fafc]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between px-5 sm:px-10">
        {/* Left: Pin-shield logo + bold wordmark */}
        <Link
          href="/"
          className="focus-ink flex items-center gap-2.5 rounded-full py-1 pr-2 text-[#1e293b] transition-opacity hover:opacity-85"
        >
          <TrustCheckLogoMark className="h-8 w-8" />
          <span className="font-heading text-[21px] font-extrabold tracking-[-0.03em] text-[#1e293b]">
            TrustCheck
          </span>
        </Link>

        {/* Center Navigation (Desktop) */}
        <nav aria-label="Navigasi utama" className="hidden items-center gap-7 md:flex">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`focus-ink inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[14px] transition-colors ${
                  active
                    ? "bg-[#e8eef5] font-semibold text-[#1e293b]"
                    : "font-medium text-[#64748b] hover:text-[#1e293b]"
                }`}
              >
                <span>{item.label}</span>
                {item.showDot && pendingModerationCount > 0 && (
                  <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#1e293b] px-1 font-mono text-[10px] font-semibold text-white tabular">
                    {pendingModerationCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right: Segmented Role Pill + Solid Ink CTA Pill */}
        <div className="flex items-center gap-2.5">
          <div className="hidden items-center rounded-full bg-[#e8eef5] p-1 sm:inline-flex">
            <button
              type="button"
              onClick={() => onSelectRole("guest")}
              className={`focus-ink min-h-[34px] cursor-pointer rounded-full px-3 text-[12px] font-semibold transition-all ${
                demoRole === "guest"
                  ? "bg-white text-[#1e293b] shadow-sm"
                  : "text-[#64748b] hover:text-[#1e293b]"
              }`}
            >
              Tamu
            </button>
            <button
              type="button"
              onClick={() => onSelectRole("demo_user")}
              className={`focus-ink min-h-[34px] cursor-pointer rounded-full px-3 text-[12px] font-semibold transition-all ${
                demoRole === "demo_user"
                  ? "bg-white text-[#3b66d4] shadow-sm"
                  : "text-[#64748b] hover:text-[#1e293b]"
              }`}
            >
              User
            </button>
          </div>

          <div ref={menuRef} className="relative">
            {demoRole === "guest" ? (
              <button
                type="button"
                onClick={() => setDemoMenuOpen((v) => !v)}
                aria-expanded={demoMenuOpen}
                className="focus-ink inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full bg-[#1e293b] px-5 text-[13.5px] font-semibold text-white shadow-sm transition-all hover:bg-[#334155] active:scale-[0.98]"
              >
                <span>Coba Demo</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    demoMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
            ) : (
              <div className="flex items-center gap-1 rounded-full bg-[#1e293b] py-1 pl-3.5 pr-1.5 text-white shadow-sm">
                <button
                  type="button"
                  onClick={() => setDemoMenuOpen((v) => !v)}
                  className="focus-ink inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-full text-[12.5px] font-semibold text-white"
                >
                  <span className="h-2 w-2 rounded-full bg-[#64748b]" />
                  <span className="whitespace-nowrap">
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
                  className="focus-ink inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/15 hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* Dropdown Menu */}
            {demoMenuOpen && (
              <div className="absolute right-0 mt-2.5 w-[278px] origin-top-right rounded-[24px] border border-[#1e293b]/10 bg-white p-2.5 shadow-[0_24px_48px_-16px_rgba(30,41,59,0.22)]">
                <div className="px-3 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748b]">
                  Akses 1-Klik Sandbox Demo
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSelectRole("demo_user");
                    setDemoMenuOpen(false);
                  }}
                  className="focus-ink flex w-full cursor-pointer items-start gap-2.5 rounded-[16px] px-3 py-2.5 text-left transition-colors hover:bg-[#e8eef5]/60"
                >
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#e8eef5] text-[#1e293b]">
                    <UserCheck className="h-3.5 w-3.5" />
                  </span>
                  <span>
                    <span className="block text-[13.5px] font-semibold text-[#1e293b]">
                      Masuk Demo User
                    </span>
                    <span className="block text-[12px] text-[#64748b]">
                      Bisa lapor ke moderator, kirim Webhook &amp; buka Riwayat
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onSelectRole("demo_moderator");
                    setDemoMenuOpen(false);
                  }}
                  className="focus-ink mt-1 flex w-full cursor-pointer items-start gap-2.5 rounded-[16px] px-3 py-2.5 text-left transition-colors hover:bg-[#e8eef5]/60"
                >
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#3b66d4]/15 text-[#3b66d4]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                  </span>
                  <span>
                    <span className="block text-[13.5px] font-semibold text-[#1e293b]">
                      Masuk Demo Moderator
                    </span>
                    <span className="block text-[12px] text-[#64748b]">
                      Akses /moderation terisolasi khusus data sandbox demo
                    </span>
                  </span>
                </button>

                <div className="my-2 h-px bg-[#1e293b]/8" />

                <Link
                  href="/login"
                  onClick={() => setDemoMenuOpen(false)}
                  className="focus-ink flex w-full items-center justify-between rounded-[14px] px-3 py-2 text-[13px] font-semibold text-[#1e293b] transition-colors hover:bg-[#e8eef5]/60"
                >
                  <span>Login / Daftar Akun</span>
                  <span>→</span>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Trigger (≥44px tap target) */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? "Tutup navigasi" : "Buka navigasi"}
            className="focus-ink inline-flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-full bg-[#e8eef5] text-[#1e293b] md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="border-b border-[#1e293b]/10 bg-[#f8fafc] px-5 pb-5 pt-3 shadow-lg md:hidden">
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
                      ? "bg-[#e8eef5] font-semibold text-[#1e293b]"
                      : "font-medium text-[#64748b] hover:bg-[#e8eef5]"
                  }`}
                >
                  <span>{item.label}</span>
                  {item.showDot && pendingModerationCount > 0 && (
                    <span className="rounded-full bg-[#1e293b] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white">
                      {pendingModerationCount} antrean
                    </span>
                  )}
                </Link>
              );
            })}
            <Link
              href="/privacy"
              onClick={() => setMobileMenuOpen(false)}
              className="flex min-h-[44px] items-center rounded-[14px] px-3.5 text-[14px] font-medium text-[#64748b] hover:bg-[#e8eef5]"
            >
              Privasi &amp; Batasan Sistem
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
