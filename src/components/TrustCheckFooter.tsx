import Link from "next/link";
import { TrustCheckLogoMark } from "@/components/TrustCheckNavbar";

export function TrustCheckFooter() {
  return (
    <footer className="border-t border-[#0f1e2e]/8 bg-white">
      <div className="mx-auto flex max-w-[1320px] flex-col gap-5 px-5 py-8 sm:px-8 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2 text-[#0f1e2e]">
            <TrustCheckLogoMark className="h-5 w-5" />
            <span className="font-serif text-[20px] leading-none">TrustCheck</span>
            <span className="ml-1 rounded-full bg-[#f5f7f9] px-2.5 py-0.5 font-mono text-[10.5px] text-[#526476]">
              Pre-Transaction Trust Layer
            </span>
          </div>
          <p className="max-w-[560px] text-[12.5px] leading-[1.55] text-[#526476]">
            Seluruh hasil analisis bersifat{" "}
            <strong className="font-medium text-[#0f1e2e]">
              indikasi risiko awal
            </strong>
            , bukan bukti atau vonis hukum, dan bukan verifikasi rekening resmi bank.
            Pengujian publik menggunakan data sintetis/fiktif.
          </p>
        </div>

        <nav
          aria-label="Navigasi footer"
          className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-[#526476]"
        >
          <Link href="/reports" className="transition-colors hover:text-[#0f1e2e]">
            Arsip Laporan
          </Link>
          <Link href="/privacy" className="transition-colors hover:text-[#0f1e2e]">
            Privasi &amp; UU PDP
          </Link>
          <Link href="/login" className="transition-colors hover:text-[#0f1e2e]">
            Login / Demo
          </Link>
        </nav>
      </div>
    </footer>
  );
}
