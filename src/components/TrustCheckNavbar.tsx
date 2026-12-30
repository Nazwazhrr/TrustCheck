"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ChevronDown, LogOut, Menu, X } from "lucide-react";
import type { DemoRole } from "@/lib/trustcheck-types";

export interface TrustCheckLogoMarkProps {
  className?: string;
  inverted?: boolean;
}

export interface TrustCheckNavbarProps {
  demoRole: DemoRole;
  onSelectRole: (role: DemoRole) => void;
  pendingModerationCount?: number;
}

const NAV_LINKS: readonly {
  href: string;
  label: string;
  showCount?: boolean;
  disabled?: boolean;
}[] = [
  { href: "/", label: "Periksa" },
  { href: "/reports", label: "Laporan" },
  { href: "/history", label: "Riwayat", disabled: true },
  { href: "/moderation", label: "Moderasi", showCount: true, disabled: true },
];

/**
 * Geometric Precision Aperture / Split-Bracket brand mark (28x28).
 * Two opposing architectural corner brackets + subtle reticle ticks framing
 * an asymmetric cobalt inspection prism.
 */
export function TrustCheckLogoMark({
  className = "h-7 w-7",
  inverted = false,
}: TrustCheckLogoMarkProps) {
  const frameFill = inverted ? "#FFFFFF" : "#0F172A";
  const tickFill = inverted ? "rgba(255, 255, 255, 0.30)" : "rgba(15, 23, 42, 0.22)";
  const prismFill = inverted ? "#60A5FA" : "#2554D7";

  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Top-left primary architectural corner bracket */}
      <path d="M2.5 2.5H12.5V5H5V12.5H2.5V2.5Z" fill={frameFill} />
      {/* Bottom-right opposing architectural corner bracket */}
      <path d="M25.5 25.5H15.5V23H23V15.5H25.5V25.5Z" fill={frameFill} />
      {/* Secondary aperture registration ticks */}
      <path d="M25.5 2.5H21V4.5H23.5V7H25.5V2.5Z" fill={tickFill} />
      <path d="M2.5 25.5H7V23.5H4.5V21H2.5V25.5Z" fill={tickFill} />
      {/* Asymmetric cobalt inspection prism */}
      <path d="M16 7.5H20.5L12 20.5H7.5L16 7.5Z" fill={prismFill} />
    </svg>
  );
}

export function TrustCheckNavbar({
  demoRole,
  onSelectRole,
  pendingModerationCount = 0,
}: TrustCheckNavbarProps) {
  const pathname = usePathname();
  const [demoMenuOpen, setDemoMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const hasMountedPillRef = useRef(false);

  useLayoutEffect(() => {
    const pill = pillRef.current;
    const activeEl = linkRefs.current[pathname];
    if (!pill) return;

    if (!activeEl) {
      gsap.set(pill, { autoAlpha: 0 });
      return;
    }

    const targetX = activeEl.offsetLeft;
    const targetWidth = activeEl.offsetWidth;

    if (!hasMountedPillRef.current) {
      gsap.set(pill, { x: targetX, width: targetWidth, autoAlpha: 1 });
      hasMountedPillRef.current = true;
    } else {
      gsap.to(pill, {
        x: targetX,
        width: targetWidth,
        autoAlpha: 1,
        duration: 0.42,
        ease: "power3.out",
        overwrite: "auto",
      });
    }
  }, [pathname]);

  useEffect(() => {
    const onResize = () => {
      const pill = pillRef.current;
      const activeEl = linkRefs.current[pathname];
      if (pill && activeEl) {
        gsap.set(pill, { x: activeEl.offsetLeft, width: activeEl.offsetWidth });
      }
    };
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setDemoMenuOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setDemoMenuOpen(false);
        setMobileMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const isModerator = demoRole === "demo_moderator";
  const activeRoleLabel = isModerator ? "Demo Moderator" : "Demo User";

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 w-full py-3.5 sm:py-4">
      <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-3 px-5 sm:px-8">
        {/* Left: Floating Logo + Wordmark */}
        <Link
          href="/"
          className={`focus-ink pointer-events-auto flex shrink-0 items-center gap-2.5 rounded-full py-1.5 transition-all duration-300 ${
            scrolled
              ? "border border-[#0F172A]/10 bg-white/92 pl-3 pr-4 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.22)] backdrop-blur-md"
              : "px-1 text-[#0F172A] hover:opacity-85"
          }`}
        >
          <TrustCheckLogoMark className="h-7 w-7 shrink-0" />
          <span className="font-heading text-[18px] font-extrabold tracking-[-0.03em] text-[#0F172A] sm:text-[19px]">
            TrustCheck
          </span>
        </Link>

        {/* Center Floating Capsule Navigation (Desktop) */}
        <nav
          ref={navRef}
          aria-label="Navigasi utama"
          className="pointer-events-auto relative hidden items-center gap-1 rounded-full border border-[#0F172A]/12 bg-white/88 p-1 shadow-[0_12px_30px_-14px_rgba(15,23,42,0.20)] backdrop-blur-md md:flex"
        >
          <span
            ref={pillRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-1 bottom-1 left-0 rounded-full bg-[#0F172A] shadow-xs opacity-0"
          />
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href;
            if (item.disabled) {
              return (
                <span
                  key={item.href}
                  aria-disabled="true"
                  title="Halaman belum tersedia"
                  className="relative z-10 inline-flex cursor-not-allowed select-none items-center gap-2 rounded-full px-4 py-1.5 text-[13.5px] font-medium text-[#64748B] opacity-40"
                >
                  <span>{item.label}</span>
                  {item.showCount && pendingModerationCount > 0 && (
                    <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#0F172A]/45 px-1.5 font-mono text-[10px] font-semibold text-white tabular">
                      {pendingModerationCount}
                    </span>
                  )}
                </span>
              );
            }
            return (
              <Link
                key={item.href}
                ref={(el) => {
                  linkRefs.current[item.href] = el;
                }}
                href={item.href}
                className={`focus-ink relative z-10 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[13.5px] transition-colors duration-300 ${
                  active
                    ? "font-semibold text-white"
                    : "font-medium text-[#475569] hover:text-[#0F172A]"
                }`}
              >
                <span>{item.label}</span>
                {item.showCount && pendingModerationCount > 0 && (
                  <span
                    className={`inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1.5 font-mono text-[10px] font-semibold tabular ${
                      active
                        ? "bg-white text-[#0F172A]"
                        : "bg-[#0F172A] text-white"
                    }`}
                  >
                    {pendingModerationCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right: Floating Session Control + Mobile Drawer Trigger */}
        <div className="pointer-events-auto flex shrink-0 items-center gap-2">
          <div ref={menuRef} className="relative">
            {demoRole === "guest" ? (
              <button
                type="button"
                onClick={() => setDemoMenuOpen((v) => !v)}
                aria-expanded={demoMenuOpen}
                aria-haspopup="menu"
                className="focus-ink inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-white/15 bg-[#0F172A]/93 px-4 text-[13px] font-semibold text-white shadow-[0_12px_30px_-14px_rgba(15,23,42,0.28)] backdrop-blur-md transition-colors hover:bg-[#0F172A] sm:px-5 sm:text-[13.5px]"
              >
                <span>Masuk / Demo</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${
                    demoMenuOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>
            ) : (
              <div className="inline-flex items-center rounded-full border border-[#0F172A]/15 bg-[#0F172A] py-1 pl-3.5 pr-1 text-white">
                <button
                  type="button"
                  onClick={() => setDemoMenuOpen((v) => !v)}
                  aria-expanded={demoMenuOpen}
                  aria-haspopup="menu"
                  title={`Sesi aktif: ${activeRoleLabel}`}
                  className="focus-ink inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full pr-2 text-[12.5px] font-semibold text-white"
                >
                  {isModerator ? (
                    <>
                      <span className="hidden sm:inline">Demo Moderator</span>
                      <span className="sm:hidden">Moderator</span>
                    </>
                  ) : (
                    <span>Demo User</span>
                  )}
                  <ChevronDown
                    className={`h-3 w-3 shrink-0 text-white/75 transition-transform duration-150 ${
                      demoMenuOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>
                <span className="h-4 w-px bg-white/20" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => {
                    onSelectRole("guest");
                    setDemoMenuOpen(false);
                  }}
                  title="Keluar sesi demo"
                  aria-label="Keluar sesi demo"
                  className="focus-ink ml-1 inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/15 hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            {/* Solid Architectural Dropdown Menu */}
            {demoMenuOpen && (
              <div
                role="menu"
                aria-label="Pilihan sesi"
                className="absolute right-0 mt-2 w-[276px] origin-top-right rounded-[16px] border border-[#0F172A]/12 bg-white p-2 shadow-[0_16px_36px_-16px_rgba(15,23,42,0.18)]"
              >
                <div className="px-3 pb-1.5 pt-1 font-mono text-[10.5px] font-medium uppercase tracking-[0.10em] text-[#64748B]">
                  Akses 1-Klik Sandbox
                </div>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onSelectRole("demo_user");
                    setDemoMenuOpen(false);
                  }}
                  className={`focus-ink flex w-full cursor-pointer items-start gap-2.5 rounded-[12px] px-3 py-2.5 text-left transition-colors ${
                    demoRole === "demo_user"
                      ? "bg-[#EEF2F7]"
                      : "hover:bg-[#EEF2F7]/70"
                  }`}
                >
                  <span className="mt-0.5 inline-flex h-6 w-9 shrink-0 items-center justify-center rounded-[5px] border border-[#0F172A]/12 bg-white font-mono text-[10px] font-semibold tracking-[0.06em] text-[#0F172A]">
                    USR
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2 text-[13.5px] font-semibold text-[#0F172A]">
                      <span>Demo User</span>
                      {demoRole === "demo_user" && (
                        <span className="font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-[#2554D7]">
                          Aktif
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block text-[12px] leading-[1.45] text-[#64748B]">
                      Kirim laporan ke moderator, webhook &amp; akses Riwayat
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onSelectRole("demo_moderator");
                    setDemoMenuOpen(false);
                  }}
                  className={`focus-ink mt-1 flex w-full cursor-pointer items-start gap-2.5 rounded-[12px] px-3 py-2.5 text-left transition-colors ${
                    demoRole === "demo_moderator"
                      ? "bg-[#EEF3FD]"
                      : "hover:bg-[#EEF2F7]/70"
                  }`}
                >
                  <span className="mt-0.5 inline-flex h-6 w-9 shrink-0 items-center justify-center rounded-[5px] border border-[#2554D7]/25 bg-[#EEF3FD] font-mono text-[10px] font-semibold tracking-[0.06em] text-[#2554D7]">
                    MOD
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2 text-[13.5px] font-semibold text-[#0F172A]">
                      <span>Demo Moderator</span>
                      {demoRole === "demo_moderator" && (
                        <span className="font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-[#2554D7]">
                          Aktif
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block text-[12px] leading-[1.45] text-[#64748B]">
                      Buka /moderation terisolasi khusus data sandbox demo
                    </span>
                  </span>
                </button>

                <div className="my-2 h-px bg-[#E2E8F0]" />

                <span
                  aria-disabled="true"
                  title="Halaman belum tersedia"
                  className="flex w-full cursor-not-allowed select-none items-center justify-between rounded-[12px] px-3 py-2 text-[13px] font-semibold text-[#64748B] opacity-45"
                >
                  <span>Login / Daftar</span>
                  <span className="text-[11px] font-medium">Segera</span>
                </span>
              </div>
            )}
          </div>

          {/* Mobile Drawer Trigger (>=44px tap target) */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? "Tutup navigasi" : "Buka navigasi"}
            className="focus-ink inline-flex h-[44px] w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-[#0F172A]/12 bg-white text-[#0F172A] transition-colors hover:bg-[#EEF2F7] md:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="border-b border-[#E2E8F0] bg-[#F7F9FC] px-5 pb-5 pt-3 shadow-[0_16px_32px_-16px_rgba(15,23,42,0.16)] md:hidden">
          <nav aria-label="Navigasi seluler" className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href;
              if (item.disabled) {
                return (
                  <span
                    key={item.href}
                    aria-disabled="true"
                    className="flex min-h-[44px] cursor-not-allowed select-none items-center justify-between rounded-[10px] px-3.5 text-[15px] font-medium text-[#64748B] opacity-40"
                  >
                    <span>{item.label}</span>
                    {item.showCount && pendingModerationCount > 0 && (
                      <span className="inline-flex items-center rounded-[5px] bg-[#0F172A]/45 px-2 py-0.5 font-mono text-[11px] font-semibold text-white tabular">
                        {pendingModerationCount} antrean
                      </span>
                    )}
                  </span>
                );
              }
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`focus-ink flex min-h-[44px] items-center justify-between rounded-[10px] px-3.5 text-[15px] transition-colors ${
                    active
                      ? "bg-[#EEF2F7] font-semibold text-[#0F172A]"
                      : "font-medium text-[#334155] hover:bg-[#EEF2F7]/70 hover:text-[#0F172A]"
                  }`}
                >
                  <span>{item.label}</span>
                  {item.showCount && pendingModerationCount > 0 && (
                    <span className="inline-flex items-center rounded-[5px] bg-[#0F172A] px-2 py-0.5 font-mono text-[11px] font-semibold text-white tabular">
                      {pendingModerationCount} antrean
                    </span>
                  )}
                </Link>
              );
            })}

            <div className="my-1.5 h-px bg-[#E2E8F0]" />

            <Link
              href="/privacy"
              onClick={() => setMobileMenuOpen(false)}
              className={`focus-ink flex min-h-[44px] items-center rounded-[10px] px-3.5 text-[14px] transition-colors ${
                pathname === "/privacy"
                  ? "bg-[#EEF2F7] font-semibold text-[#0F172A]"
                  : "font-medium text-[#64748B] hover:bg-[#EEF2F7]/70 hover:text-[#0F172A]"
              }`}
            >
              Privasi &amp; UU PDP
            </Link>
            <span
              aria-disabled="true"
              className="flex min-h-[44px] cursor-not-allowed select-none items-center justify-between rounded-[10px] px-3.5 text-[14px] font-medium text-[#64748B] opacity-45"
            >
              <span>Login / Daftar</span>
              <span className="text-[11px] font-medium">Segera</span>
            </span>
          </nav>
        </div>
      )}
    </header>
  );
}
