"use client";

import { useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  ImagePlus,
  Loader2,
  X,
} from "lucide-react";
import type { InputType } from "@/lib/agent/types";
import { INPUT_TABS, type StatsSummary } from "@/lib/trustcheck-types";

export interface HeroComposerProps {
  inputType: InputType;
  onInputTypeChange: (type: InputType) => void;
  inputText: string;
  onInputTextChange: (value: string) => void;
  screenshotFile: File | null;
  screenshotUrl: string | null;
  screenshotError: string | null;
  onUploadScreenshot: (file: File) => void;
  onRemoveScreenshot: () => void;
  emergencyChecked: boolean;
  onEmergencyCheckedChange: (checked: boolean) => void;
  isStreaming: boolean;
  onSubmit: () => void;
  statsSummary: StatsSummary | null;
}

function formatFileSizeKb(bytes: number): string {
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function HeroComposer({
  inputType,
  onInputTypeChange,
  inputText,
  onInputTextChange,
  screenshotFile,
  screenshotUrl,
  screenshotError,
  onUploadScreenshot,
  onRemoveScreenshot,
  emergencyChecked,
  onEmergencyCheckedChange,
  isStreaming,
  onSubmit,
  statsSummary,
}: HeroComposerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragDepthRef = useRef(0);
  const [isDragOver, setIsDragOver] = useState(false);
  const [revealedUrl, setRevealedUrl] = useState<string | null>(null);

  const activeTabId: InputType =
    inputType === "phone" ? "bank_account" : inputType;
  const activeTab =
    INPUT_TABS.find((tab) => tab.id === activeTabId) ?? INPUT_TABS[0];

  const isPreviewVisible =
    screenshotUrl !== null && revealedUrl === screenshotUrl;
  const canSubmit = inputText.trim().length > 0 || screenshotFile !== null;

  function handleFormSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isStreaming || !canSubmit) return;
    onSubmit();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      if (!isStreaming && canSubmit) {
        onSubmit();
      }
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      onUploadScreenshot(file);
    }
    e.target.value = "";
  }

  function handlePaste(e: React.ClipboardEvent<HTMLTextAreaElement>) {
    const items = e.clipboardData?.items;
    if (items) {
      for (let i = 0; i < items.length; i += 1) {
        const item = items[i];
        if (item.kind === "file" && item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            onUploadScreenshot(file);
            return;
          }
        }
      }
    }

    const files = e.clipboardData?.files;
    if (files && files.length > 0) {
      const imageFile = Array.from(files).find((f) =>
        f.type.startsWith("image/"),
      );
      if (imageFile) {
        e.preventDefault();
        onUploadScreenshot(imageFile);
      }
    }
  }

  function handleDragEnter(e: React.DragEvent<HTMLDivElement>) {
    if (!Array.from(e.dataTransfer.types).includes("Files")) return;
    e.preventDefault();
    dragDepthRef.current += 1;
    setIsDragOver(true);
  }

  function handleDragOver(e: React.DragEvent<HTMLDivElement>) {
    if (!Array.from(e.dataTransfer.types).includes("Files")) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
  }

  function handleDragLeave(e: React.DragEvent<HTMLDivElement>) {
    if (!Array.from(e.dataTransfer.types).includes("Files")) return;
    e.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragOver(false);
    }
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    dragDepthRef.current = 0;
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onUploadScreenshot(file);
    }
  }

  function handleTogglePreview() {
    if (!screenshotUrl) return;
    setRevealedUrl((prev) => (prev === screenshotUrl ? null : screenshotUrl));
  }

  function handleRemoveAttachment() {
    setRevealedUrl(null);
    onRemoveScreenshot();
  }

  return (
    <section className="bg-[#F7F9FC]">
      <div className="mx-auto max-w-[1240px] px-5 pt-10 pb-14 sm:px-8 lg:pt-14 lg:pb-20">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Column: Editorial Headline + Unified Forensic Intake Workbench */}
          <div className="lg:col-span-7">
            <div className="anim-fade-1 flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="inline-block h-[1.5px] w-5 shrink-0 bg-[#2554D7]"
              />
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.10em] text-[#64748B]">
                VERIFIKASI PRA-TRANSAKSI · TANPA LOGIN
              </span>
            </div>

            <h1 className="anim-fade-1 mt-3.5 font-heading text-[clamp(36px,4.3vw,54px)] font-extrabold leading-[1.04] tracking-[-0.038em] text-[#0F172A]">
              Ragu mau transfer?
              <br />
              Bedah buktinya dulu.
            </h1>

            <p className="anim-fade-2 mt-4 max-w-[560px] text-[15px] leading-[1.6] text-[#334155] sm:text-[16px]">
              Tempel chat WA, tautan{" "}
              <span className="font-mono text-[13.5px] text-[#0F172A]">
                .apk
              </span>{" "}
              atau phishing, screenshot, maupun rekening — AI Agent membedah
              indikasi risikonya sebelum uang berpindah.
            </p>

            {/* Unified Intake Workbench Card */}
            <div
              id="cek-bukti"
              onDragEnter={handleDragEnter}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`anim-fade-2 mt-6 scroll-mt-24 overflow-hidden rounded-[20px] border bg-white shadow-[0_16px_36px_-24px_rgba(15,23,42,0.14)] transition-colors focus-within:border-[#2554D7] ${
                isDragOver
                  ? "border-[#2554D7] bg-[#EEF3FD]/35"
                  : "border-[#0F172A]/12"
              }`}
            >
              <form onSubmit={handleFormSubmit}>
                {/* Integrated Top Tab Rail */}
                <div
                  role="tablist"
                  aria-label="Pilih jenis bukti untuk diperiksa"
                  className="flex items-center overflow-x-auto whitespace-nowrap border-b border-[#E2E8F0] px-2 sm:px-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                  {INPUT_TABS.map((tab) => {
                    const isActive = tab.id === activeTabId;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => onInputTypeChange(tab.id)}
                        className={`focus-ink relative inline-flex min-h-[44px] shrink-0 cursor-pointer items-center px-3.5 text-[13.5px] transition-colors sm:px-4 ${
                          isActive
                            ? "font-semibold text-[#0F172A]"
                            : "font-medium text-[#64748B] hover:text-[#0F172A]"
                        }`}
                      >
                        {tab.label}
                        {isActive && (
                          <span
                            aria-hidden="true"
                            className="absolute inset-x-3 bottom-0 h-[2px] bg-[#0F172A]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Workbench Body */}
                <div className="p-4 sm:p-5">
                  <label htmlFor="cek-bukti-textarea" className="sr-only">
                    {activeTab.label}
                  </label>
                  <textarea
                    id="cek-bukti-textarea"
                    rows={4}
                    value={inputText}
                    onChange={(e) => onInputTextChange(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onPaste={handlePaste}
                    placeholder={activeTab.placeholder}
                    className="block min-h-[108px] w-full resize-y bg-transparent text-[15px] leading-[1.6] text-[#0F172A] placeholder:text-[#64748B] focus:outline-none sm:min-h-[120px]"
                  />

                  {isDragOver && (
                    <div className="mt-2 rounded-[10px] border border-dashed border-[#2554D7] bg-[#EEF3FD] px-3 py-2 font-mono text-[11px] uppercase tracking-[0.06em] text-[#2554D7]">
                      Lepas gambar untuk melampirkan screenshot (JPG/PNG/WEBP ≤
                      3 MB)
                    </div>
                  )}

                  {activeTabId === "screenshot" &&
                    !screenshotFile &&
                    !isDragOver && (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="focus-ink mt-2 flex w-full cursor-pointer items-center justify-between gap-3 rounded-[12px] border border-dashed border-[#0F172A]/18 bg-[#F8FAFC] px-3.5 py-2.5 text-left transition-colors hover:border-[#2554D7] hover:bg-[#EEF3FD]/50"
                      >
                        <span className="inline-flex items-center gap-2 text-[13px] font-medium text-[#334155]">
                          <ImagePlus
                            className="h-4 w-4 shrink-0 text-[#2554D7]"
                            aria-hidden="true"
                          />
                          Pilih, tarik, atau tempel screenshot (Ctrl/⌘+V)
                        </span>
                        <span className="shrink-0 font-mono text-[11px] uppercase tracking-[0.06em] text-[#64748B]">
                          JPG · PNG · WEBP ≤ 3MB
                        </span>
                      </button>
                    )}

                  {/* Inline Blurred Screenshot Envelope */}
                  {screenshotFile && screenshotUrl && (
                    <div className="mt-3 flex flex-wrap items-center gap-3 rounded-[14px] border border-[#0F172A]/8 bg-[#EEF2F7] p-3">
                      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-[10px] border border-[#0F172A]/10 bg-white">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={screenshotUrl}
                          alt={`Lampiran ${screenshotFile.name}`}
                          className={`h-full w-full object-cover transition-all duration-200 ${
                            isPreviewVisible
                              ? "scale-100 blur-none"
                              : "scale-110 blur-md"
                          }`}
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px] font-medium text-[#0F172A]">
                          {screenshotFile.name}
                        </p>
                        <p className="tabular mt-0.5 font-mono text-[11px] uppercase tracking-[0.04em] text-[#64748B]">
                          {formatFileSizeKb(screenshotFile.size)} ·{" "}
                          {isPreviewVisible
                            ? "PRATINJAU TERBUKA"
                            : "DIKABURKAN PRIVAT"}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handleTogglePreview}
                          className="focus-ink inline-flex h-[34px] cursor-pointer items-center gap-1.5 rounded-[8px] border border-[#0F172A]/12 bg-white px-2.5 text-[12px] font-medium text-[#0F172A] transition-colors hover:bg-[#F8FAFC]"
                        >
                          {isPreviewVisible ? (
                            <>
                              <EyeOff
                                className="h-3.5 w-3.5 text-[#64748B]"
                                aria-hidden="true"
                              />
                              <span>Tutup</span>
                            </>
                          ) : (
                            <>
                              <Eye
                                className="h-3.5 w-3.5 text-[#64748B]"
                                aria-hidden="true"
                              />
                              <span>Lihat</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={handleRemoveAttachment}
                          className="focus-ink inline-flex h-[34px] cursor-pointer items-center gap-1 rounded-[8px] border border-[#FECACA] bg-white px-2.5 text-[12px] font-medium text-[#C81E1E] transition-colors hover:bg-[#FEF2F2]"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Inline Screenshot Validation Error */}
                  {screenshotError && (
                    <div
                      role="alert"
                      className="mt-3 flex items-start gap-2 rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[12.5px] font-medium text-[#C81E1E]"
                    >
                      <AlertCircle
                        className="mt-0.5 h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{screenshotError}</span>
                    </div>
                  )}
                </div>

                {/* Integrated Action Footer */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3.5 sm:px-5">
                  <label className="inline-flex cursor-pointer select-none items-center gap-2.5 text-[13.5px] font-medium text-[#334155] transition-colors hover:text-[#0F172A]">
                    <input
                      type="checkbox"
                      checked={emergencyChecked}
                      onChange={(e) =>
                        onEmergencyCheckedChange(e.target.checked)
                      }
                      className="focus-ink h-4 w-4 cursor-pointer rounded border-[#0F172A]/25 accent-[#C81E1E]"
                    />
                    <span
                      className={
                        emergencyChecked
                          ? "font-semibold text-[#C81E1E]"
                          : undefined
                      }
                    >
                      Sudah terlanjur klik / transfer
                    </span>
                  </label>

                  <div className="ml-auto flex items-center gap-2 sm:gap-2.5">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleFileChange}
                      className="hidden"
                      aria-label="Unggah gambar bukti maksimal 3 MB"
                    />

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="focus-ink inline-flex h-[40px] cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#0F172A]/8 bg-[#EEF2F7] px-3.5 text-[13px] font-medium text-[#0F172A] transition-colors hover:bg-[#E2E8F0]"
                    >
                      <ImagePlus
                        className="h-4 w-4 text-[#334155]"
                        aria-hidden="true"
                      />
                      <span>Unggah Gambar</span>
                    </button>

                    <button
                      type="submit"
                      disabled={isStreaming || !canSubmit}
                      className="focus-ink inline-flex h-[40px] shrink-0 cursor-pointer items-center gap-2 rounded-full bg-[#0F172A] px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#1E293B] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      {isStreaming ? (
                        <>
                          <Loader2
                            className="h-4 w-4 animate-spin"
                            aria-hidden="true"
                          />
                          <span>Membedah...</span>
                        </>
                      ) : (
                        <>
                          <span>Bedah Bukti</span>
                          <ArrowRight
                            className="h-4 w-4"
                            aria-hidden="true"
                          />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </form>
            </div>

            {/* Privacy Micro-Note */}
            <p className="mt-3 font-mono text-[11px] leading-[1.55] tracking-[0.02em] text-[#64748B]">
              Masking deterministik &amp; HMAC-SHA256 · Gunakan data sintetis ·
              Indikasi awal, bukan vonis hukum
            </p>
          </div>

          {/* Right Column: Framed Editorial Photography + Live Telemetry Caption */}
          <figure className="anim-fade-2 lg:col-span-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/hero-trustcheck.jpg"
              alt="Pengguna memeriksa pesan dan detail transaksi di ponsel sebelum mengirim uang"
              className="block aspect-[16/10] w-full rounded-[20px] border border-[#0F172A]/8 bg-[#EEF2F7] object-cover object-[74%_25%] lg:aspect-[4/5]"
            />
            <figcaption className="tabular mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.06em] text-[#64748B]">
              <span>
                {statsSummary
                  ? `${statsSummary.publishedCount} LAPORAN TERPUBLIKASI · ${statsSummary.patternsCount} POLA MODUS`
                  : "— LAPORAN TERPUBLIKASI · — POLA MODUS"}
              </span>
              <span>REF · IASC OJK 157</span>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
