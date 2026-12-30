"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Copy, Loader2, PhoneCall } from "lucide-react";
import {
  BANK_EMERGENCY_GUIDES,
  type BankEmergencyGuide,
  type WorkbenchAnalysis,
} from "@/lib/trustcheck-types";

export interface RescuePanelProps {
  analysis: WorkbenchAnalysis;
  emergencyChecked: boolean;
  emergencyRecordedAt: string | null;
  onRecordEmergency: () => Promise<void>;
  standaloneEmergency?: boolean;
}

type RescueTab = "script" | "emergency";
type BankChannelId = BankEmergencyGuide["id"];

const VALID_BANK_IDS: readonly BankChannelId[] = [
  "BCA",
  "BRI",
  "Mandiri",
  "BNI",
  "E-Wallet",
];

const DEFAULT_VERIFICATION_SCRIPT =
  "Halo, untuk keamanan transaksi saya hanya melanjutkan konfirmasi melalui aplikasi atau kanal resmi.";

function resolveBankChannel(raw?: string): BankChannelId {
  if (!raw) return "BCA";
  const normalized = raw.trim().toLowerCase();
  const matched = VALID_BANK_IDS.find((id) => id.toLowerCase() === normalized);
  if (matched) return matched;
  if (normalized.includes("bri")) return "BRI";
  if (normalized.includes("mandiri")) return "Mandiri";
  if (normalized.includes("bni")) return "BNI";
  if (
    normalized.includes("wallet") ||
    normalized.includes("dana") ||
    normalized.includes("gopay") ||
    normalized.includes("ovo") ||
    normalized.includes("shopee")
  ) {
    return "E-Wallet";
  }
  return "BCA";
}

async function copyTextSafe(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand("copy");
      document.body.removeChild(textarea);
      return copied;
    } catch {
      return false;
    }
  }
}

export function RescuePanel({
  analysis,
  emergencyChecked,
  emergencyRecordedAt,
  onRecordEmergency,
  standaloneEmergency = false,
}: RescuePanelProps) {
  const emergencyTrigger = Boolean(standaloneEmergency || emergencyChecked);
  const recommendedBank = resolveBankChannel(
    analysis.suggestedAction.recommendedBankChannel,
  );
  const bankScopeKey = `${analysis.id}:${recommendedBank}`;

  const [tabOverride, setTabOverride] = useState<{
    trigger: boolean;
    tab: RescueTab;
  } | null>(null);
  const [bankOverride, setBankOverride] = useState<{
    scope: string;
    bank: BankChannelId;
  } | null>(null);
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const [copiedScript, setCopiedScript] = useState(false);
  const [isRecordingEmergency, setIsRecordingEmergency] = useState(false);

  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const activeTab: RescueTab =
    tabOverride && tabOverride.trigger === emergencyTrigger
      ? tabOverride.tab
      : emergencyTrigger
        ? "emergency"
        : "script";

  const selectedBank: BankChannelId =
    bankOverride && bankOverride.scope === bankScopeKey
      ? bankOverride.bank
      : recommendedBank;

  const activeBankGuide =
    BANK_EMERGENCY_GUIDES.find((guide) => guide.id === selectedBank) ??
    BANK_EMERGENCY_GUIDES[0];

  const verificationScript =
    analysis.suggestedAction.verificationScript?.trim() ||
    DEFAULT_VERIFICATION_SCRIPT;

  const completedStepCount = activeBankGuide.steps.filter((_, idx) =>
    Boolean(checkedSteps[`${activeBankGuide.id}-${idx}`]),
  ).length;

  const handleCopyScript = async () => {
    const ok = await copyTextSafe(verificationScript);
    if (!ok) return;
    setCopiedScript(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedScript(false), 2000);
  };

  const handleRecordEmergency = async () => {
    if (isRecordingEmergency) return;
    setIsRecordingEmergency(true);
    try {
      await onRecordEmergency();
    } finally {
      setIsRecordingEmergency(false);
    }
  };

  return (
    <div className="flex h-full flex-col rounded-[18px] border border-[#0F172A]/8 bg-[#EEF2F7] p-6 text-[#0F172A]">
      {/* Header & Segmented Tab Switcher */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className={`inline-block h-[1.5px] w-4 shrink-0 ${
                activeTab === "emergency" ? "bg-[#C81E1E]" : "bg-[#0F172A]"
              }`}
            />
            <p
              className={`font-mono text-[11px] font-semibold uppercase tracking-[0.10em] ${
                activeTab === "emergency" ? "text-[#C81E1E]" : "text-[#64748B]"
              }`}
            >
              {standaloneEmergency
                ? "PROTOKOL DARURAT 5 MENIT · AKSES CEPAT"
                : activeTab === "emergency"
                  ? "PROTOKOL DARURAT 5 MENIT"
                  : "PENYELAMATAN CEPAT · SKRIP UJI"}
            </p>
          </div>

          <h3 className="mt-2 font-heading text-[22px] font-extrabold leading-[1.15] tracking-[-0.025em] text-[#0F172A] sm:text-[24px]">
            {standaloneEmergency && activeTab === "emergency"
              ? "Langkah darurat 5 menit pertama"
              : "Penyelamatan cepat"}
          </h3>

          <p className="mt-1 text-[13.5px] leading-[1.5] text-[#64748B]">
            {activeTab === "emergency"
              ? "Pilih bank atau dompet digital terkait untuk hotline resmi, rujukan IASC OJK, dan urutan pemblokiran."
              : "Uji keaslian pengirim dengan balasan netral tanpa membuka tautan atau membagikan data sensitif."}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Mode penyelamatan cepat"
          className="inline-flex shrink-0 rounded-full border border-[#0F172A]/10 bg-white p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "script"}
            onClick={() =>
              setTabOverride({ trigger: emergencyTrigger, tab: "script" })
            }
            className={`focus-ink min-h-[36px] cursor-pointer rounded-full px-3.5 text-[12px] font-semibold transition-colors ${
              activeTab === "script"
                ? "bg-[#0F172A] text-white"
                : "text-[#334155] hover:text-[#0F172A]"
            }`}
          >
            Skrip Balas
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "emergency"}
            onClick={() =>
              setTabOverride({ trigger: emergencyTrigger, tab: "emergency" })
            }
            className={`focus-ink min-h-[36px] cursor-pointer rounded-full px-3.5 text-[12px] font-semibold transition-colors ${
              activeTab === "emergency"
                ? "bg-[#C81E1E] text-white"
                : "text-[#C81E1E] hover:bg-[#FEF2F2]"
            }`}
          >
            Darurat 5 Mnt
          </button>
        </div>
      </div>

      {/* Tab 1: Skrip Balas */}
      {activeTab === "script" ? (
        <div className="mt-5 flex flex-1 flex-col justify-between gap-5">
          <div className="rounded-[14px] border border-[#0F172A]/10 bg-white p-4 sm:p-5">
            <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[#64748B]">
              SKRIP BALASAN VERIFIKASI
            </p>
            <blockquote className="mt-2.5 text-[14.5px] leading-[1.65] text-[#0F172A]">
              &ldquo;{verificationScript}&rdquo;
            </blockquote>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#0F172A]/10 pt-4">
            <button
              type="button"
              onClick={handleCopyScript}
              className="focus-ink inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-[#0F172A] px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#1E293B]"
            >
              {copiedScript ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Skrip Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>Salin Skrip Balasan</span>
                </>
              )}
            </button>

            <span className="font-mono text-[11px] text-[#64748B]">
              Jangan kirim OTP, PIN, atau CVV
            </span>
          </div>
        </div>
      ) : (
        /* Tab 2: Darurat 5 Mnt */
        <div
          className={`mt-5 flex flex-1 flex-col justify-between gap-5 ${
            standaloneEmergency
              ? "lg:grid lg:grid-cols-12 lg:items-start lg:gap-6"
              : ""
          }`}
        >
          {/* Bank Chips + Official Hotline & IASC OJK Plate */}
          <div
            className={
              standaloneEmergency ? "space-y-4 lg:col-span-5" : "space-y-3.5"
            }
          >
            <div className="flex flex-wrap items-center gap-1.5">
              {BANK_EMERGENCY_GUIDES.map((bank) => {
                const isSelected = selectedBank === bank.id;
                return (
                  <button
                    key={bank.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() =>
                      setBankOverride({ scope: bankScopeKey, bank: bank.id })
                    }
                    className={`focus-ink min-h-[36px] cursor-pointer rounded-full border px-3.5 text-[12px] font-semibold transition-colors ${
                      isSelected
                        ? "border-[#C81E1E] bg-[#C81E1E] text-white"
                        : "border-[#0F172A]/12 bg-white text-[#0F172A] hover:bg-[#F7F9FC]"
                    }`}
                  >
                    {bank.id}
                  </button>
                );
              })}
            </div>

            <div className="rounded-[14px] border border-[#0F172A]/10 bg-white p-4">
              <div className="flex items-start gap-2.5">
                <PhoneCall className="mt-0.5 h-4 w-4 shrink-0 text-[#C81E1E]" />
                <div className="min-w-0">
                  <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[#64748B]">
                    HOTLINE RESMI · {activeBankGuide.id}
                  </p>
                  <p className="mt-1 text-[14px] font-bold leading-[1.4] text-[#C81E1E] tabular">
                    {activeBankGuide.name}: {activeBankGuide.hotline}
                  </p>
                  <p className="mt-1 text-[12.5px] leading-[1.5] text-[#334155]">
                    {activeBankGuide.channelNote}
                  </p>
                </div>
              </div>

              <div className="mt-3.5 flex flex-wrap items-baseline justify-between gap-2 border-t border-[#E2E8F0] pt-3">
                <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
                  RUJUKAN LINTAS BANK
                </span>
                <span className="font-mono text-[12px] font-semibold text-[#0F172A] tabular">
                  IASC OJK (iasc.ojk.go.id / 157)
                </span>
              </div>
            </div>
          </div>

          {/* Interactive Strike-Through Step Checklist & Emergency Activation CTA */}
          <div
            className={
              standaloneEmergency
                ? "flex h-full flex-col justify-between gap-4 lg:col-span-7"
                : "flex flex-1 flex-col justify-between gap-4"
            }
          >
            <div>
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#334155]">
                  Urutan tindakan cepat
                </span>
                <span className="font-mono text-[11px] font-semibold text-[#64748B] tabular">
                  {completedStepCount}/{activeBankGuide.steps.length} SELESAI
                </span>
              </div>

              <ul className="space-y-2">
                {activeBankGuide.steps.map((step, index) => {
                  const stepKey = `${activeBankGuide.id}-${index}`;
                  const isChecked = Boolean(checkedSteps[stepKey]);
                  return (
                    <li key={stepKey}>
                      <label className="flex cursor-pointer items-start gap-2.5 rounded-[12px] border border-[#0F172A]/8 bg-white/80 px-3 py-2.5 text-[13px] leading-[1.5] text-[#0F172A] transition-colors hover:bg-white">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) =>
                            setCheckedSteps((prev) => ({
                              ...prev,
                              [stepKey]: e.target.checked,
                            }))
                          }
                          className="mt-0.5 h-4 w-4 shrink-0 accent-[#0F172A]"
                        />
                        <span className="font-mono text-[11px] font-semibold text-[#64748B] tabular">
                          0{index + 1}
                        </span>
                        <span
                          className={
                            isChecked ? "text-[#64748B] line-through" : ""
                          }
                        >
                          {step}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#0F172A]/10 pt-4">
              <button
                type="button"
                onClick={handleRecordEmergency}
                disabled={isRecordingEmergency}
                className="focus-ink inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-[#C81E1E] px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#991B1B] disabled:cursor-not-allowed disabled:opacity-65"
              >
                {isRecordingEmergency ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Mencatat...</span>
                  </>
                ) : (
                  <>
                    <span>Catat Aktivasi Darurat</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              {emergencyRecordedAt && (
                <span className="inline-flex items-center rounded-[6px] border border-[#0F766E]/25 bg-white px-3 py-1.5 font-mono text-[11.5px] font-semibold text-[#0F766E] tabular">
                  TERCATAT · {emergencyRecordedAt}
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
