"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type Dispatch,
  type SetStateAction,
} from "react";
import type { CheckSseEvent, InputType, ToolTraceItem } from "@/lib/agent/types";
import {
  ALLOWED_IMAGE_TYPES,
  INITIAL_IDLE_ANALYSIS,
  MAX_SCREENSHOT_BYTES,
  runAdaptiveLocalAnalysis,
  type DemoRole,
  type ReportState,
  type StatsSummary,
  type WorkbenchAnalysis,
} from "@/lib/trustcheck-types";

export type EffectiveRole =
  | "guest"
  | "user"
  | "moderator"
  | "demo_user"
  | "demo_moderator";

export interface AuthUserSummary {
  id: string;
  email: string | null;
  fullName: string | null;
  role: "user" | "moderator";
  isDemoAccount?: boolean;
}

const ROLE_STORAGE_KEY = "trustcheck_demo_role";
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const roleListeners = new Set<() => void>();
let memoryRole: DemoRole = "guest";

function subscribeRole(callback: () => void): () => void {
  roleListeners.add(callback);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === ROLE_STORAGE_KEY) {
      callback();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }
  return () => {
    roleListeners.delete(callback);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function getRoleSnapshot(): DemoRole {
  try {
    const saved = window.localStorage.getItem(ROLE_STORAGE_KEY);
    if (
      saved === "demo_user" ||
      saved === "demo_moderator" ||
      saved === "guest"
    ) {
      memoryRole = saved;
      return saved;
    }
  } catch {
    // Ignore storage access errors and use in-memory fallback
  }
  return memoryRole;
}

function getServerRoleSnapshot(): DemoRole {
  return "guest";
}

function setStoredDemoRole(role: DemoRole): void {
  memoryRole = role;
  try {
    window.localStorage.setItem(ROLE_STORAGE_KEY, role);
  } catch {
    // Ignore storage access errors
  }
  roleListeners.forEach((listener) => listener());
}

function isValidDemoRole(value: unknown): value is DemoRole {
  return (
    value === "guest" || value === "demo_user" || value === "demo_moderator"
  );
}

function isValidEffectiveRole(value: unknown): value is EffectiveRole {
  return (
    value === "guest" ||
    value === "user" ||
    value === "moderator" ||
    value === "demo_user" ||
    value === "demo_moderator"
  );
}

export interface UseTrustCheckSessionReturn {
  // Stats, auth & role
  demoRole: DemoRole;
  effectiveRole: EffectiveRole;
  authUser: AuthUserSummary | null;
  isSessionReady: boolean;
  selectRole: (role: DemoRole) => Promise<void>;
  refreshSession: () => Promise<void>;
  refreshStats: (scope?: "demo" | "production" | "all") => Promise<void>;
  pendingModerationCount: number;
  setPendingModerationCount: Dispatch<SetStateAction<number>>;
  statsSummary: StatsSummary | null;

  // Unified input & screenshot state
  inputType: InputType;
  setInputType: (mode: InputType) => void;
  inputText: string;
  setInputText: (val: string) => void;
  screenshotFile: File | null;
  screenshotUrl: string | null;
  screenshotError: string | null;
  uploadScreenshot: (file: File) => boolean;
  removeScreenshot: () => void;
  emergencyChecked: boolean;
  setEmergencyChecked: (checked: boolean) => void;

  // Live SSE check state & actions
  analysis: WorkbenchAnalysis;
  isStreaming: boolean;
  visibleTraceCount: number;
  hasActiveAnalysis: boolean;
  runCheck: (overrideText?: string) => Promise<void>;
  submitClarification: (reply: string) => Promise<void>;
  resetCheck: () => void;

  // Post-check HITL & emergency reporting
  reportState: ReportState;
  isSubmittingReport: boolean;
  reportError: string | null;
  emergencyRecordedAt: string | null;
  submitReport: (
    privateNote: string,
    optInScreenshot?: boolean,
  ) => Promise<boolean>;
  markSafe: () => Promise<void>;
  undoMarkSafe: () => void;
  recordEmergency: () => Promise<void>;
}

export function useTrustCheckSession(): UseTrustCheckSessionReturn {
  const demoRole = useSyncExternalStore(
    subscribeRole,
    getRoleSnapshot,
    getServerRoleSnapshot,
  );
  const [effectiveRole, setEffectiveRole] = useState<EffectiveRole>("guest");
  const [authUser, setAuthUser] = useState<AuthUserSummary | null>(null);
  const [isSessionReady, setIsSessionReady] = useState(false);

  const [pendingModerationCount, setPendingModerationCount] = useState(0);
  const [statsSummary, setStatsSummary] = useState<StatsSummary | null>(null);

  const [inputType, setInputType] = useState<InputType>("message");
  const [inputText, setInputText] = useState("");
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [screenshotUrl, setScreenshotUrl] = useState<string | null>(null);
  const [screenshotError, setScreenshotError] = useState<string | null>(null);
  const [emergencyChecked, setEmergencyChecked] = useState(false);

  const [analysis, setAnalysis] = useState<WorkbenchAnalysis>(
    INITIAL_IDLE_ANALYSIS,
  );
  const [isStreaming, setIsStreaming] = useState(false);
  const [visibleTraceCount, setVisibleTraceCount] = useState(0);

  const [reportState, setReportState] = useState<ReportState>({
    status: "idle",
  });
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [emergencyRecordedAt, setEmergencyRecordedAt] = useState<string | null>(
    null,
  );

  const abortRef = useRef<AbortController | null>(null);
  const screenshotUrlRef = useRef<string | null>(null);

  const refreshStats = useCallback(
    async (scope?: "demo" | "production" | "all") => {
      try {
        const url = scope
          ? `/api/stats/summary?scope=${encodeURIComponent(scope)}`
          : "/api/stats/summary";
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) return;

        const data = (await res.json()) as {
          ok?: boolean;
          pendingModerationCount?: number;
          publishedCount?: number;
          patternsCount?: number;
        };

        if (!data?.ok) return;
        if (typeof data.pendingModerationCount === "number") {
          setPendingModerationCount(data.pendingModerationCount);
        }
        if (
          typeof data.publishedCount === "number" &&
          typeof data.patternsCount === "number"
        ) {
          setStatsSummary({
            publishedCount: data.publishedCount,
            patternsCount: data.patternsCount,
          });
        }
      } catch {
        // Ignore transient stats refresh errors
      }
    },
    [],
  );

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch("/api/demo/auth", { cache: "no-store" });
      if (!res.ok) return;

      const data = (await res.json()) as {
        ok?: boolean;
        demoRole?: unknown;
        effectiveRole?: unknown;
        authUser?: AuthUserSummary | null;
      };

      if (!data?.ok) return;

      const nextDemoRole: DemoRole = isValidDemoRole(data.demoRole)
        ? data.demoRole
        : "guest";
      const nextEffectiveRole: EffectiveRole = isValidEffectiveRole(
        data.effectiveRole,
      )
        ? data.effectiveRole
        : nextDemoRole;

      setStoredDemoRole(nextDemoRole);
      setEffectiveRole(nextEffectiveRole);
      setAuthUser(data.authUser ?? null);
    } catch {
      // Ignore transient auth sync errors
    } finally {
      setIsSessionReady(true);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      await refreshSession();
      if (!active) return;
      await refreshStats();
    })();

    return () => {
      active = false;
    };
  }, [refreshSession, refreshStats]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (screenshotUrlRef.current) {
        URL.revokeObjectURL(screenshotUrlRef.current);
      }
    };
  }, []);

  const selectRole = useCallback(
    async (role: DemoRole) => {
      setStoredDemoRole(role);
      setEffectiveRole(role);
      if (role === "guest") {
        setAuthUser(null);
      }

      try {
        const res = await fetch("/api/demo/auth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role }),
        });

        if (res.ok) {
          const data = (await res.json()) as {
            ok?: boolean;
            demoRole?: unknown;
            effectiveRole?: unknown;
            authUser?: AuthUserSummary | null;
          };

          if (data?.ok) {
            const resolvedDemoRole: DemoRole = isValidDemoRole(data.demoRole)
              ? data.demoRole
              : role;
            const resolvedEffectiveRole: EffectiveRole = isValidEffectiveRole(
              data.effectiveRole,
            )
              ? data.effectiveRole
              : resolvedDemoRole;

            setStoredDemoRole(resolvedDemoRole);
            setEffectiveRole(resolvedEffectiveRole);
            setAuthUser(data.authUser ?? null);
          }
        }
      } catch {
        // Best-effort role sync
      }

      await refreshStats();
    },
    [refreshStats],
  );

  const uploadScreenshot = useCallback((file: File): boolean => {
    if (
      !(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)
    ) {
      setScreenshotError("Format gambar harus JPG, PNG, atau WEBP.");
      return false;
    }
    if (file.size > MAX_SCREENSHOT_BYTES) {
      setScreenshotError(
        "Ukuran screenshot melebihi batas 3 MB. Kompres gambar lalu coba lagi.",
      );
      return false;
    }

    setScreenshotError(null);
    if (screenshotUrlRef.current) {
      URL.revokeObjectURL(screenshotUrlRef.current);
    }
    const nextUrl = URL.createObjectURL(file);
    screenshotUrlRef.current = nextUrl;
    setScreenshotFile(file);
    setScreenshotUrl(nextUrl);
    setInputType("screenshot");
    return true;
  }, []);

  const removeScreenshot = useCallback(() => {
    if (screenshotUrlRef.current) {
      URL.revokeObjectURL(screenshotUrlRef.current);
      screenshotUrlRef.current = null;
    }
    setScreenshotFile(null);
    setScreenshotUrl(null);
    setScreenshotError(null);
  }, []);

  const runLiveBackendCheck = useCallback(
    async (params: {
      mode: InputType;
      text: string;
      parentCheckId?: string | null;
      parentCheck?: WorkbenchAnalysis | null;
      clarificationReply?: string;
    }) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsStreaming(true);
      setVisibleTraceCount(0);
      setReportState({ status: "idle" });
      setReportError(null);
      setEmergencyRecordedAt(null);
      setAnalysis({
        ...INITIAL_IDLE_ANALYSIS,
        id: "streaming",
        inputType: params.mode,
        rawInputText: params.text,
        agentReasoning:
          "AI Agent sedang menyusun rencana pemeriksaan dan mengeksekusi tool secara adaptif...",
      });

      const processEvent = (
        rawBlock: string,
        liveTracesRef: { current: ToolTraceItem[] },
      ) => {
        const line = rawBlock
          .split("\n")
          .find((l) => l.startsWith("data: "));
        if (!line) return;

        const event = JSON.parse(line.slice(6)) as CheckSseEvent;
        if (event.type === "agent_plan") {
          setAnalysis((prev) => ({ ...prev, agentPlan: event.plan }));
        } else if (event.type === "tool_start") {
          const runningItem: ToolTraceItem = {
            tool: event.tool,
            status: "running",
            summary: event.label,
          };
          liveTracesRef.current = [
            ...liveTracesRef.current.filter((t) => t.tool !== event.tool),
            runningItem,
          ];
          setAnalysis((prev) => ({
            ...prev,
            toolTrace: liveTracesRef.current,
          }));
          setVisibleTraceCount(liveTracesRef.current.length);
        } else if (event.type === "tool_result") {
          const idx = liveTracesRef.current.findIndex(
            (t) => t.tool === event.trace.tool,
          );
          if (idx >= 0) {
            liveTracesRef.current = liveTracesRef.current.map((t, i) =>
              i === idx ? event.trace : t,
            );
          } else {
            liveTracesRef.current = [...liveTracesRef.current, event.trace];
          }
          setAnalysis((prev) => ({
            ...prev,
            toolTrace: liveTracesRef.current,
          }));
          setVisibleTraceCount(liveTracesRef.current.length);
        } else if (
          event.type === "final_result" ||
          event.type === "needs_clarification"
        ) {
          const finalResult = event.result as WorkbenchAnalysis;
          setAnalysis(finalResult);
          setVisibleTraceCount(finalResult.toolTrace.length);
          setIsStreaming(false);
        } else if (event.type === "error") {
          throw new Error(event.message);
        }
      };

      try {
        let response: Response;
        if (screenshotFile) {
          const form = new FormData();
          form.append("inputType", params.mode);
          form.append("text", params.text);
          if (params.parentCheckId) {
            form.append("parentCheckId", params.parentCheckId);
          }
          if (params.clarificationReply) {
            form.append("clarificationReply", params.clarificationReply);
          }
          form.append("screenshot", screenshotFile);
          response = await fetch("/api/checks", {
            method: "POST",
            body: form,
            signal: controller.signal,
          });
        } else {
          response = await fetch("/api/checks", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              inputType: params.mode,
              text: params.text,
              parentCheckId: params.parentCheckId ?? null,
              clarificationReply: params.clarificationReply,
            }),
            signal: controller.signal,
          });
        }

        if (!response.ok || !response.body) {
          throw new Error(`HTTP ${response.status}`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        const liveTracesRef = { current: [] as ToolTraceItem[] };

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const parts = buffer.split("\n\n");
          buffer = parts.pop() ?? "";

          for (const part of parts) {
            if (part.trim()) {
              processEvent(part, liveTracesRef);
            }
          }
        }

        if (buffer.trim()) {
          processEvent(buffer, liveTracesRef);
        }

        setIsStreaming(false);
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
        const fallback = runAdaptiveLocalAnalysis({
          inputType: params.mode,
          text: params.text,
          hasScreenshot: Boolean(screenshotFile),
          screenshotName: screenshotFile?.name,
          parentCheck: params.parentCheck ?? null,
          clarificationReply: params.clarificationReply,
          mode: "fallback_deterministic",
        });
        setAnalysis(fallback);
        setVisibleTraceCount(fallback.toolTrace.length);
        setIsStreaming(false);
      }
    },
    [screenshotFile],
  );

  const runCheck = useCallback(
    async (overrideText?: string) => {
      const textToCheck = (overrideText ?? inputText).trim();
      if (!textToCheck && !screenshotFile) {
        return;
      }

      if (typeof overrideText === "string" && overrideText !== inputText) {
        setInputText(overrideText);
      }

      const detectedType: InputType = screenshotFile
        ? "screenshot"
        : /^https?:\/\//i.test(textToCheck)
          ? "url"
          : inputType === "bank_account"
            ? "bank_account"
            : /^[0-9\-\+\s]{8,20}$/.test(textToCheck)
              ? "phone"
              : inputType;

      await runLiveBackendCheck({
        mode: detectedType,
        text: textToCheck,
      });
    },
    [inputText, inputType, runLiveBackendCheck, screenshotFile],
  );

  const submitClarification = useCallback(
    async (reply: string) => {
      const cleanReply = reply.trim();
      if (!cleanReply) return;

      const isUuid = UUID_REGEX.test(analysis.id);
      await runLiveBackendCheck({
        mode: analysis.inputType,
        text: analysis.rawInputText || inputText,
        parentCheckId: isUuid ? analysis.id : null,
        parentCheck: analysis,
        clarificationReply: cleanReply,
      });
    },
    [analysis, inputText, runLiveBackendCheck],
  );

  const resetCheck = useCallback(() => {
    abortRef.current?.abort();
    setIsStreaming(false);
    setVisibleTraceCount(0);
    setAnalysis(INITIAL_IDLE_ANALYSIS);
    setReportState({ status: "idle" });
    setReportError(null);
    setEmergencyRecordedAt(null);
  }, []);

  const submitReport = useCallback(
    async (privateNote: string, optInScreenshot = false): Promise<boolean> => {
      if (!UUID_REGEX.test(analysis.id)) {
        setReportError(
          "Sesi pemeriksaan ini berjalan pada mode cadangan lokal dan belum tersimpan di database. Jalankan Bedah Bukti kembali saat server terhubung.",
        );
        return false;
      }

      setIsSubmittingReport(true);
      setReportError(null);

      try {
        let res: Response;
        if (optInScreenshot && screenshotFile) {
          const form = new FormData();
          form.append("checkSessionId", analysis.id);
          form.append("decision", "submit_report");
          form.append("userNote", privateNote);
          form.append("optInScreenshot", "true");
          form.append("screenshot", screenshotFile);
          res = await fetch("/api/reports", {
            method: "POST",
            body: form,
          });
        } else {
          res = await fetch("/api/reports", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              checkSessionId: analysis.id,
              decision: "submit_report",
              userNote: privateNote,
              optInScreenshot,
            }),
          });
        }

        const data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          reportCode?: string;
          draft?: string;
          webhookDispatched?: boolean;
          webhookTime?: string;
          pendingModerationCount?: number;
        };

        if (!res.ok || !data.ok) {
          throw new Error(data.error || "Gagal mengirim laporan.");
        }

        setReportState({
          status: "reported",
          reportCode: data.reportCode,
          draft: data.draft,
          webhookDispatched: Boolean(data.webhookDispatched),
          webhookTime: data.webhookTime,
        });
        setPendingModerationCount((prev) =>
          typeof data.pendingModerationCount === "number"
            ? data.pendingModerationCount
            : prev + 1,
        );
        return true;
      } catch (err) {
        setReportError(
          err instanceof Error ? err.message : "Gagal mengirim laporan.",
        );
        return false;
      } finally {
        setIsSubmittingReport(false);
      }
    },
    [analysis.id, screenshotFile],
  );

  const markSafe = useCallback(async () => {
    setReportError(null);
    setReportState({ status: "marked_safe" });

    if (!UUID_REGEX.test(analysis.id)) return;

    try {
      await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          checkSessionId: analysis.id,
          decision: "mark_safe_false_positive",
        }),
      });
    } catch {
      // Best-effort audit persistence
    }
  }, [analysis.id]);

  const undoMarkSafe = useCallback(() => {
    setReportState({ status: "idle" });
  }, []);

  const recordEmergency = useCallback(async () => {
    const now = new Date().toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
    setEmergencyRecordedAt(now);

    if (!UUID_REGEX.test(analysis.id)) return;

    try {
      await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          checkSessionId: analysis.id,
          decision: "trigger_emergency_mode",
        }),
      });
    } catch {
      // Best-effort audit persistence
    }
  }, [analysis.id]);

  const hasActiveAnalysis = isStreaming || analysis.id !== "idle";

  return {
    demoRole,
    effectiveRole,
    authUser,
    isSessionReady,
    selectRole,
    refreshSession,
    refreshStats,
    pendingModerationCount,
    setPendingModerationCount,
    statsSummary,
    inputType,
    setInputType,
    inputText,
    setInputText,
    screenshotFile,
    screenshotUrl,
    screenshotError,
    uploadScreenshot,
    removeScreenshot,
    emergencyChecked,
    setEmergencyChecked,
    analysis,
    isStreaming,
    visibleTraceCount,
    hasActiveAnalysis,
    runCheck,
    submitClarification,
    resetCheck,
    reportState,
    isSubmittingReport,
    reportError,
    emergencyRecordedAt,
    submitReport,
    markSafe,
    undoMarkSafe,
    recordEmergency,
  };
}
