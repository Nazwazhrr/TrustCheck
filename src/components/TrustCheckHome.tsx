"use client";

import { useCallback, useEffect, useRef } from "react";
import { useTrustCheckSession } from "@/hooks/useTrustCheckSession";
import { TrustCheckNavbar } from "@/components/TrustCheckNavbar";
import { TrustCheckFooter } from "@/components/TrustCheckFooter";
import { HeroComposer } from "@/components/home/HeroComposer";
import {
  EvidenceAnatomyCard,
  VerdictMonolith,
} from "@/components/home/VerdictPanel";
import { AgentTracePanel } from "@/components/home/AgentTracePanel";
import { HitlDecisionPanel } from "@/components/home/HitlDecisionPanel";
import { RescuePanel } from "@/components/home/RescuePanel";
import { HowItWorksSection } from "@/components/home/HowItWorksSection";
import { ArchiveCtaSection } from "@/components/home/ArchiveCtaSection";

export function TrustCheckHome() {
  const session = useTrustCheckSession();
  const scrollTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (scrollTimerRef.current !== null) {
        window.clearTimeout(scrollTimerRef.current);
      }
    };
  }, []);

  const scrollToElement = useCallback((elementId: string) => {
    if (scrollTimerRef.current !== null) {
      window.clearTimeout(scrollTimerRef.current);
    }
    window.requestAnimationFrame(() => {
      scrollTimerRef.current = window.setTimeout(() => {
        const el = document.getElementById(elementId);
        el?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 40);
    });
  }, []);

  const handleRunCheck = useCallback(() => {
    if (!session.inputText.trim() && !session.screenshotFile) {
      return;
    }
    void session.runCheck();
    scrollToElement("hasil-bedah");
  }, [session, scrollToElement]);

  const handleEmergencyCheckedChange = useCallback(
    (checked: boolean) => {
      session.setEmergencyChecked(checked);
      if (checked) {
        scrollToElement("bento-aksi");
      }
    },
    [session, scrollToElement],
  );

  const handleResetCheck = useCallback(() => {
    session.resetCheck();
    scrollToElement("cek-bukti");
  }, [session, scrollToElement]);

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F9FC] text-[#0F172A]">
      <TrustCheckNavbar
        demoRole={session.demoRole}
        onSelectRole={session.selectRole}
        pendingModerationCount={session.pendingModerationCount}
      />

      <main className="flex-1">
        {/* Act I — Editorial Hero & Unified Forensic Intake Workbench */}
        <HeroComposer
          inputType={session.inputType}
          onInputTypeChange={session.setInputType}
          inputText={session.inputText}
          onInputTextChange={session.setInputText}
          screenshotFile={session.screenshotFile}
          screenshotUrl={session.screenshotUrl}
          screenshotError={session.screenshotError}
          onUploadScreenshot={session.uploadScreenshot}
          onRemoveScreenshot={session.removeScreenshot}
          emergencyChecked={session.emergencyChecked}
          onEmergencyCheckedChange={handleEmergencyCheckedChange}
          isStreaming={session.isStreaming}
          onSubmit={handleRunCheck}
          statsSummary={session.statsSummary}
        />

        {/* Act II — Progressive Forensic Dossier (collapsed when idle) */}
        {!session.hasActiveAnalysis && session.emergencyChecked && (
          <section
            id="bento-aksi"
            aria-label="Protokol Darurat 5 Menit"
            className="anim-reveal scroll-mt-[84px] border-y border-[#E2E8F0] bg-[#EEF2F7]/60 py-10"
          >
            <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
              <RescuePanel
                analysis={session.analysis}
                emergencyChecked={session.emergencyChecked}
                emergencyRecordedAt={session.emergencyRecordedAt}
                onRecordEmergency={session.recordEmergency}
                standaloneEmergency
              />
            </div>
          </section>
        )}

        {session.hasActiveAnalysis && (
          <section
            aria-label="Hasil Bedah Forensik"
            className="anim-reveal border-y border-[#E2E8F0] bg-[#EEF2F7]/60 py-12"
          >
            <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
              {/* Zone A: Verdict Monolith + Inline Adaptive Clarification */}
              <div id="hasil-bedah" className="scroll-mt-[84px]">
                <VerdictMonolith
                  analysis={session.analysis}
                  isStreaming={session.isStreaming}
                  onSubmitClarification={session.submitClarification}
                  onResetCheck={handleResetCheck}
                />
              </div>

              {/* Zone B: Evidence Anatomy + Co-Located Live AI Agent Trace */}
              <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <EvidenceAnatomyCard
                    analysis={session.analysis}
                    isStreaming={session.isStreaming}
                  />
                </div>
                <div className="lg:col-span-5">
                  <AgentTracePanel
                    analysis={session.analysis}
                    isStreaming={session.isStreaming}
                    visibleTraceCount={session.visibleTraceCount}
                  />
                </div>
              </div>

              {/* Zone C: Human-in-the-Loop Gate + Rescue Dock */}
              <div
                id="bento-aksi"
                className="mt-6 grid scroll-mt-[84px] grid-cols-1 items-stretch gap-6 lg:grid-cols-12"
              >
                <div className="flex flex-col lg:col-span-6 [&>*]:flex-1">
                  <HitlDecisionPanel
                    analysis={session.analysis}
                    isStreaming={session.isStreaming}
                    demoRole={session.demoRole}
                    screenshotFile={session.screenshotFile}
                    reportState={session.reportState}
                    isSubmittingReport={session.isSubmittingReport}
                    reportError={session.reportError}
                    onQuickDemoUser={() => session.selectRole("demo_user")}
                    onSubmitReport={session.submitReport}
                    onMarkSafe={session.markSafe}
                    onUndoMarkSafe={session.undoMarkSafe}
                  />
                </div>
                <div className="flex flex-col lg:col-span-6 [&>*]:flex-1">
                  <RescuePanel
                    analysis={session.analysis}
                    emergencyChecked={session.emergencyChecked}
                    emergencyRecordedAt={session.emergencyRecordedAt}
                    onRecordEmergency={session.recordEmergency}
                  />
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Act III — Calm Editorial Context */}
        <HowItWorksSection />

        {/* Act IV — Community Archive Strip */}
        <ArchiveCtaSection statsSummary={session.statsSummary} />
      </main>

      {/* Act V — Grounded Footer */}
      <TrustCheckFooter />
    </div>
  );
}
