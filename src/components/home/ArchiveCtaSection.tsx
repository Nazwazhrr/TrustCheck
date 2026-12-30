import Link from "next/link";
import type { StatsSummary } from "@/lib/trustcheck-types";

export interface ArchiveCtaSectionProps {
  statsSummary: StatsSummary | null;
}

export function ArchiveCtaSection({ statsSummary }: ArchiveCtaSectionProps) {
  const publishedValue =
    statsSummary !== null ? String(statsSummary.publishedCount) : "—";
  const patternsValue =
    statsSummary !== null ? String(statsSummary.patternsCount) : "—";

  return (
    <section className="bg-[#F7F9FC] pb-16 pt-2 sm:pb-24 sm:pt-4">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <div className="rounded-[20px] border border-[#0F172A]/10 bg-white p-8 shadow-[0_16px_36px_-24px_rgba(15,23,42,0.14)] sm:p-10">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            {/* Left: Editorial headline & context */}
            <div className="max-w-[540px]">
              <div className="flex items-center gap-2.5">
                <span
                  className="inline-block h-[1.5px] w-5 bg-[#2554D7]"
                  aria-hidden="true"
                />
                <span className="font-mono text-[11px] font-medium uppercase tracking-[0.10em] text-[#64748B]">
                  ARSIP KOMUNITAS TERVERIFIKASI
                </span>
              </div>

              <h2 className="mt-3 font-heading text-[24px] font-extrabold leading-[1.15] tracking-[-0.03em] text-[#0F172A] sm:text-[30px]">
                Kenali pola modus yang sedang beredar sebelum jatuh korban.
              </h2>

              <p className="mt-2.5 text-[14.5px] leading-[1.6] text-[#334155]">
                Seluruh entri di arsip publik telah melalui moderasi manusia
                serta penyamaran identitas otomatis sesuai prinsip UU PDP.
              </p>
            </div>

            {/* Right: Live telemetry counts + Horizontal CTA pair */}
            <div className="flex flex-col items-start gap-6 border-t border-[#E2E8F0] pt-6 lg:items-end lg:border-t-0 lg:pt-0">
              <dl className="flex flex-wrap items-center gap-x-8 gap-y-4">
                <div className="flex shrink-0 flex-col-reverse">
                  <dt className="mt-1.5 whitespace-nowrap font-mono text-[10.5px] font-medium uppercase tracking-[0.09em] text-[#64748B]">
                    LAPORAN TERPUBLIKASI
                  </dt>
                  <dd className="font-heading text-[32px] font-extrabold leading-none tracking-[-0.04em] text-[#0F172A] tabular sm:text-[36px]">
                    {publishedValue}
                  </dd>
                </div>

                <div className="flex shrink-0 flex-col-reverse sm:border-l sm:border-[#E2E8F0] sm:pl-8">
                  <dt className="mt-1.5 whitespace-nowrap font-mono text-[10.5px] font-medium uppercase tracking-[0.09em] text-[#64748B]">
                    POLA MODUS AKTIF
                  </dt>
                  <dd className="font-heading text-[32px] font-extrabold leading-none tracking-[-0.04em] text-[#0F172A] tabular sm:text-[36px]">
                    {patternsValue}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/reports"
                  className="focus-ink inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full bg-[#0F172A] px-6 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#1E293B]"
                >
                  <span>Buka Arsip Laporan</span>
                  <span aria-hidden="true">→</span>
                </Link>
                <Link
                  href="/privacy"
                  className="focus-ink inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full border border-[#0F172A]/18 bg-white px-5 text-[13.5px] font-semibold text-[#0F172A] transition-colors hover:bg-[#EEF2F7]"
                >
                  Privasi &amp; UU PDP
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
