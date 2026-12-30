"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { InputType } from "@/lib/agent/types";
import {
  DEMO_PRESETS,
  runAdaptiveLocalAnalysis,
  type DemoPreset,
  type DemoRole,
  type WorkbenchAnalysis,
} from "@/lib/trustcheck-demo";
import { TrustCheckNavbar } from "@/components/TrustCheckNavbar";
import { SpotKatHero } from "@/components/SpotKatHero";
import { SpotKatSections } from "@/components/SpotKatSections";
import { TrustCheckFooter } from "@/components/TrustCheckFooter";

const MAX_SCREENSHOT_BYTES = 3 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function TrustCheckHome() {
  const [demoRole, setDemoRole] = useState<DemoRole>("guest");
  const [pendingModerationCount, setPendingModerationCount] = useState(3);

  const [quickQuery, setQuickQuery] = useState("");
  const [inputType, setInputType] = useState<InputType>("message");
  const [inputText, setInputText] = useState(DEMO_PRESETS[0].sampleText);
  const [activePresetId, setActivePresetId] = useState<string | null>(
    DEMO_PRESETS[0].id,
  );

  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [screenshotUrl, setScreenshotUrl] = useState<string | null>(null);
  const [screenshotError, setScreenshotError] = useState<string | null>(null);
  const [emergencyChecked, setEmergencyChecked] = useState(false);

  const [analysis, setAnalysis] = useState<WorkbenchAnalysis>(
    DEMO_PRESETS[0].result,
  );
  const [isStreaming, setIsStreaming] = useState(false);
  const [visibleTraceCount, setVisibleTraceCount] = useState(
    DEMO_PRESETS[0].result.toolTrace.length,
  );

  const streamTimersRef = useRef<number[]>([]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("trustcheck_demo_role") as DemoRole | null;
      if (saved === "demo_user" || saved === "demo_moderator" || saved === "guest") {
        setDemoRole(saved);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  useEffect(() => {
    return () => {
      streamTimersRef.current.forEach((id) => window.clearTimeout(id));
      if (screenshotUrl) URL.revokeObjectURL(screenshotUrl);
    };
  }, [screenshotUrl]);

  const handleSelectRole = useCallback((role: DemoRole) => {
    setDemoRole(role);
    try {
      window.localStorage.setItem("trustcheck_demo_role", role);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const clearStreamTimers = useCallback(() => {
    streamTimersRef.current.forEach((id) => window.clearTimeout(id));
    streamTimersRef.current = [];
  }, []);

  const animateAgentResult = useCallback(
    (nextResult: WorkbenchAnalysis) => {
      clearStreamTimers();
      setAnalysis(nextResult);
      setIsStreaming(true);
      setVisibleTraceCount(1);

      const total = nextResult.toolTrace.length;
      for (let i = 1; i <= total; i++) {
        const timerId = window.setTimeout(() => {
          setVisibleTraceCount(i);
          if (i === total) {
            setIsStreaming(false);
          }
        }, i * 240);
        streamTimersRef.current.push(timerId);
      }
    },
    [clearStreamTimers],
  );

  const scrollToResult = useCallback(() => {
    const el = document.getElementById("hasil-bedah");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const scrollToLookup = useCallback(() => {
    const el = document.getElementById("cek-bukti");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const handleUploadScreenshot = useCallback(
    (file: File) => {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        setScreenshotError("Format gambar harus JPG, PNG, atau WEBP.");
        scrollToLookup();
        return;
      }
      if (file.size > MAX_SCREENSHOT_BYTES) {
        setScreenshotError("Ukuran screenshot melebihi batas 3 MB. Kompres gambar lalu coba lagi.");
        scrollToLookup();
        return;
      }

      setScreenshotError(null);
      if (screenshotUrl) URL.revokeObjectURL(screenshotUrl);
      const nextUrl = URL.createObjectURL(file);
      setScreenshotFile(file);
      setScreenshotUrl(nextUrl);
      setInputType("screenshot");
      setActivePresetId(null);
      scrollToLookup();
    },
    [screenshotUrl, scrollToLookup],
  );

  const handleRemoveScreenshot = useCallback(() => {
    if (screenshotUrl) URL.revokeObjectURL(screenshotUrl);
    setScreenshotFile(null);
    setScreenshotUrl(null);
    setScreenshotError(null);
  }, [screenshotUrl]);

  const handleSelectPreset = useCallback(
    (preset: DemoPreset) => {
      setActivePresetId(preset.id);
      setInputType(preset.inputType);
      setInputText(preset.sampleText);
      setQuickQuery(preset.sampleText);
      setEmergencyChecked(false);
      animateAgentResult(preset.result);
      scrollToResult();
    },
    [animateAgentResult, scrollToResult],
  );

  const executeCheck = useCallback(
    (overrideText?: string) => {
      const textToCheck = (overrideText ?? inputText).trim();
      if (!textToCheck && !screenshotFile) {
        handleSelectPreset(DEMO_PRESETS[0]);
        return;
      }

      const matchedPreset = DEMO_PRESETS.find(
        (p) => p.sampleText.trim() === textToCheck && !screenshotFile,
      );
      if (matchedPreset) {
        setActivePresetId(matchedPreset.id);
        animateAgentResult(matchedPreset.result);
        scrollToResult();
        return;
      }

      setActivePresetId(null);
      const detectedType: InputType = screenshotFile
        ? "screenshot"
        : /^https?:\/\//i.test(textToCheck)
          ? "url"
          : /^[0-9\-\+\s]{8,20}$/.test(textToCheck)
            ? "phone"
            : inputType;

      const computed = runAdaptiveLocalAnalysis({
        inputType: detectedType,
        text: textToCheck,
        hasScreenshot: Boolean(screenshotFile),
        screenshotName: screenshotFile?.name,
      });
      animateAgentResult(computed);
      scrollToResult();
    },
    [animateAgentResult, handleSelectPreset, inputText, inputType, screenshotFile, scrollToResult],
  );

  const handleQuickSubmit = useCallback(
    (query: string) => {
      const trimmed = query.trim();
      if (trimmed) {
        setInputText(trimmed);
        executeCheck(trimmed);
      } else {
        executeCheck();
      }
    },
    [executeCheck],
  );

  const handleSubmitClarification = useCallback(
    (reply: string) => {
      const computed = runAdaptiveLocalAnalysis({
        inputType: analysis.inputType,
        text: "",
        hasScreenshot: Boolean(screenshotFile),
        screenshotName: screenshotFile?.name,
        parentCheck: analysis,
        clarificationReply: reply,
      });
      setActivePresetId(null);
      animateAgentResult(computed);
    },
    [analysis, animateAgentResult, screenshotFile],
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#f8fafc] text-[#1e293b]">
      <TrustCheckNavbar
        demoRole={demoRole}
        onSelectRole={handleSelectRole}
        pendingModerationCount={pendingModerationCount}
      />

      <main className="flex-1">
        <SpotKatHero
          quickQuery={quickQuery}
          onQuickQueryChange={setQuickQuery}
          onQuickSubmit={handleQuickSubmit}
          onSelectPreset={handleSelectPreset}
          onUploadScreenshot={handleUploadScreenshot}
          activePresetId={activePresetId}
        />

        <SpotKatSections
          inputType={inputType}
          onInputTypeChange={setInputType}
          inputText={inputText}
          onInputTextChange={(val) => {
            setInputText(val);
            if (activePresetId) setActivePresetId(null);
          }}
          screenshotFile={screenshotFile}
          screenshotUrl={screenshotUrl}
          screenshotError={screenshotError}
          onUploadScreenshot={handleUploadScreenshot}
          onRemoveScreenshot={handleRemoveScreenshot}
          emergencyChecked={emergencyChecked}
          onEmergencyCheckedChange={setEmergencyChecked}
          onRunCheck={() => executeCheck()}
          onSelectPreset={handleSelectPreset}
          onSubmitClarification={handleSubmitClarification}
          activePresetId={activePresetId}
          analysis={analysis}
          isStreaming={isStreaming}
          visibleTraceCount={visibleTraceCount}
          demoRole={demoRole}
          onQuickDemoUser={() => handleSelectRole("demo_user")}
          onReportSubmitted={() => setPendingModerationCount((c) => c + 1)}
        />
      </main>

      <TrustCheckFooter />
    </div>
  );
}
