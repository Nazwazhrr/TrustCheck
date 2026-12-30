import Link from "next/link";

export function TrustCheckFooter() {
  return (
    <footer className="bg-[#1e293b] text-white">
      <div className="mx-auto max-w-[1280px] px-5 pb-12 pt-16 sm:px-10 sm:pt-20">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-12">
          {/* Column 1: TrustCheck */}
          <div>
            <h3 className="font-heading text-[18px] font-bold tracking-[-0.02em] text-white">
              TrustCheck
            </h3>
            <ul className="mt-4 space-y-2.5 text-[14.5px] text-white/80">
              <li>
                <a href="#cek-bukti" className="transition-colors hover:text-white">
                  Bedah Bukti Sekarang
                </a>
              </li>
              <li>
                <a href="#cara-kerja" className="transition-colors hover:text-white">
                  Cara Kerja Agen
                </a>
              </li>
              <li>
                <a href="#hasil-bedah" className="transition-colors hover:text-white">
                  Hasil &amp; Indikasi Awal
                </a>
              </li>
              <li>
                <a href="#bento-aksi" className="transition-colors hover:text-white">
                  Darurat 5 Menit
                </a>
              </li>
            </ul>
          </div>

          {/* Column 2: Halaman P0 */}
          <div>
            <h3 className="font-heading text-[18px] font-bold tracking-[-0.02em] text-white">
              Halaman &amp; Akses
            </h3>
            <ul className="mt-4 space-y-2.5 text-[14.5px] text-white/80">
              <li>
                <Link href="/reports" className="transition-colors hover:text-white">
                  Arsip Laporan Publik
                </Link>
              </li>
              <li>
                <Link href="/history" className="transition-colors hover:text-white">
                  Riwayat Pemeriksaan
                </Link>
              </li>
              <li>
                <Link href="/moderation" className="transition-colors hover:text-white">
                  Antrean Moderasi
                </Link>
              </li>
              <li>
                <Link href="/login" className="transition-colors hover:text-white">
                  Login &amp; Akun Demo 1-Klik
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Privasi & Batasan */}
          <div>
            <h3 className="font-heading text-[18px] font-bold tracking-[-0.02em] text-white">
              Privasi &amp; Batasan
            </h3>
            <p className="mt-4 text-[14px] leading-[1.65] text-white/80">
              Seluruh hasil TrustCheck bersifat{" "}
              <strong className="font-semibold text-white">
                indikasi risiko awal
              </strong>
              , bukan bukti atau vonis hukum, dan bukan verifikasi rekening resmi
              bank. Pengujian publik wajib memakai data sintetis/fiktif.
            </p>
            <div className="mt-4">
              <Link
                href="/privacy"
                className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#e8eef5] underline decoration-[#e8eef5]/50 underline-offset-4 hover:text-white"
              >
                <span>Baca Kebijakan Privasi &amp; UU PDP</span>
                <span>→</span>
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-3 border-t border-white/15 pt-7 text-[12.5px] text-white/70 sm:flex-row sm:items-center">
          <p>© 2026 TrustCheck — Pre-Transaction Trust Layer</p>
          <p>Dilindungi HMAC-SHA256 · Rujukan Resmi IASC OJK (157)</p>
        </div>
      </div>
    </footer>
  );
}
