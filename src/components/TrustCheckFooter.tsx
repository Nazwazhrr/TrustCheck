import Link from "next/link";
import { TrustCheckLogoMark } from "@/components/TrustCheckNavbar";

export function TrustCheckFooter() {
  return (
    <footer className="border-t border-white/10 bg-[#0F172A] text-white">
      <div className="mx-auto max-w-[1240px] px-5 pb-12 pt-14 sm:px-8 sm:pt-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-12">
          {/* Column 1: Brand Identity & Workbench Anchors */}
          <div>
            <Link
              href="/"
              className="focus-ink inline-flex items-center gap-2.5 rounded-[8px] py-0.5 text-white transition-opacity hover:opacity-90"
            >
              <TrustCheckLogoMark inverted className="h-7 w-7 shrink-0" />
              <span className="font-heading text-[19px] font-extrabold tracking-[-0.03em] text-white">
                TrustCheck
              </span>
            </Link>
            <p className="mt-4 max-w-[34ch] text-[14px] leading-[1.65] text-[#CBD5E1]">
              Lapisan verifikasi pra-transaksi untuk membedah indikasi penipuan
              pada pesan, tautan, tangkapan layar, dan rekening sebelum kamu
              bertindak.
            </p>
            <ul className="mt-5 space-y-2 text-[14px] text-[#94A3B8]">
              <li>
                <Link
                  href="/"
                  className="focus-ink rounded-[4px] transition-colors hover:text-white"
                >
                  Periksa Bukti Sekarang
                </Link>
              </li>
              <li>
                <Link
                  href="/#cara-kerja"
                  className="focus-ink rounded-[4px] transition-colors hover:text-white"
                >
                  Cara Kerja Agen
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 2: Halaman & Akses (P0 Routes) */}
          <div>
            <h3 className="font-mono text-[11px] font-medium uppercase tracking-[0.10em] text-[#94A3B8]">
              Halaman &amp; Akses
            </h3>
            <ul className="mt-4 space-y-2.5 text-[14.5px] text-[#CBD5E1]">
              <li>
                <Link
                  href="/"
                  className="focus-ink rounded-[4px] transition-colors hover:text-white"
                >
                  Periksa Bukti
                </Link>
              </li>
              <li>
                <Link
                  href="/reports"
                  className="focus-ink rounded-[4px] transition-colors hover:text-white"
                >
                  Arsip Laporan Publik
                </Link>
              </li>
              <li>
                <Link
                  href="/history"
                  className="focus-ink rounded-[4px] transition-colors hover:text-white"
                >
                  Riwayat Pemeriksaan
                </Link>
              </li>
              <li>
                <Link
                  href="/moderation"
                  className="focus-ink rounded-[4px] transition-colors hover:text-white"
                >
                  Antrean Moderasi
                </Link>
              </li>
              <li>
                <Link
                  href="/login"
                  className="focus-ink rounded-[4px] transition-colors hover:text-white"
                >
                  Login &amp; Akun Demo
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Privasi & Batasan */}
          <div>
            <h3 className="font-mono text-[11px] font-medium uppercase tracking-[0.10em] text-[#94A3B8]">
              Privasi &amp; Batasan
            </h3>
            <p className="mt-4 text-[14px] leading-[1.65] text-[#CBD5E1]">
              Seluruh hasil TrustCheck bersifat{" "}
              <strong className="font-semibold text-white">
                indikasi risiko awal
              </strong>
              , bukan bukti atau vonis hukum, dan bukan verifikasi rekening
              resmi bank. Pengujian publik wajib menggunakan data sintetis atau
              fiktif.
            </p>
            <div className="mt-5">
              <Link
                href="/privacy"
                className="focus-ink inline-flex items-center gap-1.5 rounded-[4px] text-[14px] font-semibold text-white underline decoration-white/35 underline-offset-4 transition-colors hover:decoration-white"
              >
                <span>Privasi &amp; UU PDP</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-white/12 pt-6 text-[12.5px] text-[#94A3B8] sm:flex-row sm:items-center">
          <p>© 2026 TrustCheck — Pre-Transaction Trust Layer</p>
          <p className="font-mono text-[11.5px] tracking-[0.04em] text-[#94A3B8]">
            HMAC-SHA256 · IASC OJK (157)
          </p>
        </div>
      </div>
    </footer>
  );
}
