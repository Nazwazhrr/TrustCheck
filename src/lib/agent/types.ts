export type InputType = "url" | "phone" | "bank_account" | "message" | "screenshot";

export type ScamCategory =
  | "phishing_link"
  | "apk_malware"
  | "marketplace_fraud"
  | "fake_cs"
  | "investment_scam"
  | "other"
  | "unknown";

export type RiskLevel = "insufficient_data" | "low" | "medium" | "high";

export type AnalysisMode = "gemini_agent" | "fallback_deterministic" | "demo_cached";

export type SessionStatus =
  | "needs_clarification"
  | "checked"
  | "submitted_report"
  | "marked_safe"
  | "emergency_triggered";

export interface AgentPlanStep {
  id: string;
  tool: string;
  label: string;
  reason: string;
}

export interface ToolTraceItem {
  tool: string;
  status: "running" | "completed" | "skipped" | "waiting_human" | "failed";
  durationMs?: number;
  summary: string;
}

export interface SuggestedAction {
  verificationScript?: string;
  emergencySteps?: string[];
  recommendedBankChannel?: string;
}

export interface CheckSessionResult {
  id: string;
  parentCheckId: string | null;
  inputType: InputType;
  maskedIdentifier: string;
  summaryExcerpt: string;
  publicSummary: string;
  category: ScamCategory;
  needsClarification: boolean;
  clarificationQuestions: string[];
  riskScore: number | null;
  riskLevel: RiskLevel;
  indicators: string[];
  publicIndicators: string[];
  agentPlan: AgentPlanStep[];
  agentReasoning: string;
  toolTrace: ToolTraceItem[];
  suggestedAction: SuggestedAction;
  analysisMode: AnalysisMode;
  sessionStatus: SessionStatus;
  isDemo: boolean;
  createdAt: string;
}

export type CheckSseEvent =
  | { type: "agent_plan"; plan: AgentPlanStep[] }
  | { type: "tool_start"; tool: string; label: string }
  | { type: "tool_result"; trace: ToolTraceItem }
  | { type: "needs_clarification"; result: CheckSessionResult }
  | { type: "final_result"; result: CheckSessionResult }
  | { type: "error"; message: string };
