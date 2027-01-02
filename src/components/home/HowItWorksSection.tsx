const WORKFLOW_STEPS = [
  {
    index: "01",
    title: "Tempel bukti apa adanya",
    description:
      "Masukkan pesan WhatsApp, tautan mencurigakan, tangkapan layar hingga 3 MB, atau nomor rekening. Data sensitif disamarkan secara deterministik sebelum diproses.",
  },
  {
    index: "02",
    title: "AI Agent membedah secara adaptif",
    description:
      "Sistem memilih langkah pemeriksaan sesuai konteks — menetralkan tautan (defang), mendeteksi jebakan .apk atau tekanan urgensi, mencocokkan arsip modus, hingga meminta klarifikasi bila informasi belum utuh.",
  },
  {
    index: "03",
    title: "Keputusan & penyelamatan di tanganmu",
    description:
      "Kamu menerima indikasi risiko awal yang transparan beserta alasan indikatornya. Lanjutkan dengan melapor ke moderator, menyalin skrip balasan aman, atau membuka protokol darurat 5 menit menuju bank dan IASC OJK 157.",
  },
] as const;

export function HowItWorksSection() {
  return (
    <section
      id="cara-kerja"
      className="border-t border-[#E2E8F0] bg-[#F7F9FC] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Left 6 cols: Swiss editorial numbered list */}
          <div className="lg:col-span-6">
            <div className="flex items-center gap-2.5">
              <span
                className="inline-block h-[1.5px] w-5 bg-[#2554D7]"
                aria-hidden="true"
              />
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.10em] text-[#64748B]">
                CARA KERJA VERIFIKASI
              </span>
            </div>

            <h2 className="mt-4 font-heading text-[28px] font-extrabold leading-[1.1] tracking-[-0.03em] text-[#0F172A] sm:text-[36px]">
              Tiga langkah membedah bukti sebelum kamu transfer.
            </h2>

            <p className="mt-3 max-w-[48ch] text-[15px] leading-[1.6] text-[#334155]">
              Dirancang untuk memberi jeda jernih di saat mendesak — tanpa
              syarat login dan tanpa mengubah indikasi awal menjadi vonis hukum.
            </p>

            <ol className="mt-8 divide-y divide-[#E2E8F0] border-y border-[#E2E8F0]">
              {WORKFLOW_STEPS.map((step) => (
                <li
                  key={step.index}
                  className="grid grid-cols-[40px_1fr] gap-4 py-5 sm:grid-cols-[48px_1fr] sm:gap-5 sm:py-6"
                >
                  <span className="pt-0.5 font-mono text-[13px] font-semibold tracking-[0.06em] text-[#2554D7] tabular">
                    {step.index}
                  </span>
                  <div>
                    <h3 className="font-heading text-[17px] font-bold leading-[1.3] tracking-[-0.015em] text-[#0F172A]">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-[14.5px] leading-[1.6] text-[#334155]">
                      {step.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* Right 6 cols: Asymmetrical 2-photo editorial still-life diptych */}
          <div className="flex flex-col gap-6 lg:col-span-6 lg:pt-2">
            <figure className="w-full sm:w-[86%]">
              <div className="overflow-hidden rounded-[18px] border border-[#0F172A]/10 bg-[#EEF2F7]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/polaroid-phishing.jpg"
                  alt="Ilustrasi ponsel dan kartu bank untuk modus phishing tautan dan transfer rekening"
                  loading="lazy"
                  decoding="async"
                  className="aspect-[16/10] w-full object-cover object-center"
                />
              </div>
              <figcaption className="mt-2.5 flex items-center justify-between gap-3 px-0.5">
                <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.09em] text-[#64748B]">
                  MODUS · PHISHING &amp; REKENING
                </span>
                <span className="font-mono text-[10.5px] text-[#64748B] tabular">
                  01 / BUKTI
                </span>
              </figcaption>
            </figure>

            <figure className="w-full sm:ml-auto sm:w-[82%]">
              <div className="overflow-hidden rounded-[18px] border border-[#0F172A]/10 bg-[#EEF2F7]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/polaroid-apk.jpg"
                  alt="Ilustrasi paket kurir dan ponsel untuk modus kiriman file .apk palsu"
                  loading="lazy"
                  decoding="async"
                  className="aspect-[16/10] w-full object-cover object-[50%_62%]"
                />
              </div>
              <figcaption className="mt-2.5 flex items-center justify-between gap-3 px-0.5">
                <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.09em] text-[#64748B]">
                  MODUS · PAKET &amp; FILE .APK
                </span>
                <span className="font-mono text-[10.5px] text-[#64748B] tabular">
                  02 / BUKTI
                </span>
              </figcaption>
            </figure>
          </div>
        </div>
      </div>
    </section>
  );
}
