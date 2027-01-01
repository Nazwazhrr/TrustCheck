import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { runDeterministicForensics } from "@/lib/agent/forensics";
import { runAgenticForensicsLoop } from "@/lib/agent/gemini";
import { analyzeChannelMismatch, probeUrlLive } from "@/lib/agent/skills";
import type {
  AnalysisMode,
  InputType,
  RiskLevel,
  ScamCategory,
  ToolTraceItem,
} from "@/lib/agent/types";
import { buildCookieHeader, resolveActorContext } from "@/lib/security/actor";
import { hashIdentifier } from "@/lib/security/hmac";
import { redactPublicPii } from "@/lib/security/redactor";
import { createServiceRoleClient } from "@/lib/supabase/server";
import type { WorkbenchAnalysis } from "@/lib/trustcheck-demo";

const MAX_SCREENSHOT_BYTES = 3 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const VALID_INPUT_TYPES = new Set<InputType>([
  "url",
  "phone",
  "bank_account",
  "message",
  "screenshot",
]);
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface ParentSessionRow {
  id: string;
  user_id: string | null;
  guest_session_hash: string | null;
  is_demo: boolean;
  input_type: InputType;
  masked_identifier: string;
  summary_excerpt: string;
  session_status: string;
  needs_clarification: boolean;
  category: ScamCategory;
}

function sseChunk(event: Record<string, unknown>): Uint8Array {
  const encoder = new TextEncoder();
  return encoder.encode(`data: ${JSON.stringify(event)}\n\n`);
}

export async function POST(req: NextRequest) {
  let inputType: InputType = "message";
  let text = "";
  let rawParentCheckId: string | null = null;
  let clarificationReply: string | undefined;
  let imageBase64: string | undefined;
  let imageMimeType: string | undefined;
  let screenshotName: string | undefined;

  try {
    const contentType = req.headers.get("content-type") || "";
    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      const rawType = String(form.get("inputType") || "message") as InputType;
      inputType = VALID_INPUT_TYPES.has(rawType) ? rawType : "message";
      text = String(form.get("text") || "");
      const rawParent = form.get("parentCheckId");
      rawParentCheckId = rawParent ? String(rawParent).trim() || null : null;
      const rawClarify = form.get("clarificationReply");
      clarificationReply = rawClarify ? String(rawClarify) : undefined;

      const file = form.get("screenshot");
      if (file instanceof File && file.size > 0) {
        if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
          return new Response(
            JSON.stringify({ error: "Format gambar harus JPG, PNG, atau WEBP." }),
            { status: 400, headers: { "Content-Type": "application/json" } },
          );
        }
        if (file.size > MAX_SCREENSHOT_BYTES) {
          return new Response(
            JSON.stringify({ error: "Ukuran screenshot melebihi batas 3 MB." }),
            { status: 400, headers: { "Content-Type": "application/json" } },
          );
        }
        const buf = Buffer.from(await file.arrayBuffer());
        imageBase64 = buf.toString("base64");
        imageMimeType = file.type;
        screenshotName = file.name;
        inputType = "screenshot";
      }
    } else {
      const body = (await req.json()) as {
        inputType?: InputType;
        text?: string;
        parentCheckId?: string | null;
        clarificationReply?: string;
      };
      if (body.inputType && VALID_INPUT_TYPES.has(body.inputType)) {
        inputType = body.inputType;
      }
      text = typeof body.text === "string" ? body.text : "";
      rawParentCheckId =
        typeof body.parentCheckId === "string" && body.parentCheckId.trim()
          ? body.parentCheckId.trim()
          : null;
      clarificationReply =
        typeof body.clarificationReply === "string" ? body.clarificationReply : undefined;
    }
  } catch {
    return new Response(JSON.stringify({ error: "Payload tidak valid." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (!text.trim() && !imageBase64 && !clarificationReply?.trim()) {
    return new Response(
      JSON.stringify({ error: "Masukkan chat, tautan, nomor, atau screenshot terlebih dahulu." }),
      { status: 400, headers: { "Content-Type": "application/json" } },
    );
  }

  // Resolve actor identity & demo/production scope strictly on the server
  const actor = await resolveActorContext(req);
  const isDemo = actor.isDemo;
  const authUserId = actor.authUserId;

  let guestToken = actor.guestToken;
  let guestSessionHash = actor.guestSessionHash;
  let shouldSetGuestCookie = false;
  if (!guestToken) {
    guestToken = randomUUID();
    guestSessionHash = hashIdentifier(guestToken);
    shouldSetGuestCookie = true;
  } else if (!guestSessionHash) {
    guestSessionHash = hashIdentifier(guestToken);
  }

  const supabase = createServiceRoleClient();

  // Best-effort rate limiting (consume_rate_limit returns table row(s))
  try {
    const { data: rateData, error: rateError } = await supabase.rpc("consume_rate_limit", {
      p_key: `checks:${authUserId || guestSessionHash}`,
      p_limit: 40,
      p_window_seconds: 3600,
    });
    if (rateError) {
      console.error("[/api/checks] consume_rate_limit RPC error:", rateError.message);
    } else {
      const row = Array.isArray(rateData) ? rateData[0] : rateData;
      if (row && typeof row === "object" && (row as { allowed?: boolean }).allowed === false) {
        return new Response(
          JSON.stringify({
            error: "Batas pemeriksaan per jam tercapai. Coba lagi nanti.",
            resetAt: (row as { reset_at?: string }).reset_at ?? null,
          }),
          { status: 429, headers: { "Content-Type": "application/json" } },
        );
      }
    }
  } catch (err) {
    console.error("[/api/checks] consume_rate_limit exception:", err);
  }

  // Validate parentCheckId (UUID format + ownership + scope) and enrich missing text from parent
  let parentCheckId: string | null = null;
  let validatedParentSession: ParentSessionRow | null = null;

  if (rawParentCheckId) {
    if (!UUID_REGEX.test(rawParentCheckId)) {
      return new Response(
        JSON.stringify({ error: "Format parentCheckId tidak valid." }),
        { status: 400, headers: { "Content-Type": "application/json" } },
      );
    }

    const { data: parentRow, error: parentErr } = await supabase
      .from("check_sessions")
      .select(
        "id, user_id, guest_session_hash, is_demo, input_type, masked_identifier, summary_excerpt, session_status, needs_clarification, category",
      )
      .eq("id", rawParentCheckId)
      .maybeSingle();

    if (parentErr) {
      console.error("[/api/checks] fetch parent check_session error:", parentErr.message);
      return new Response(
        JSON.stringify({ error: "Gagal memverifikasi sesi klarifikasi induk." }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }

    if (!parentRow) {
      return new Response(
        JSON.stringify({ error: "Sesi pemeriksaan induk tidak ditemukan." }),
        { status: 404, headers: { "Content-Type": "application/json" } },
      );
    }

    const ownerMatches =
      (authUserId !== null && parentRow.user_id === authUserId) ||
      (guestSessionHash !== null && parentRow.guest_session_hash === guestSessionHash) ||
      (isDemo && parentRow.is_demo === true && parentRow.user_id === null);

    if (!ownerMatches || parentRow.is_demo !== isDemo) {
      return new Response(
        JSON.stringify({ error: "Akses ke sesi pemeriksaan induk ditolak." }),
        { status: 403, headers: { "Content-Type": "application/json" } },
      );
    }

    validatedParentSession = parentRow as ParentSessionRow;
    parentCheckId = validatedParentSession.id;

    if (!text.trim()) {
      text = [validatedParentSession.masked_identifier, validatedParentSession.summary_excerpt]
        .filter(Boolean)
        .join(" — ");
      if (!imageBase64 && VALID_INPUT_TYPES.has(validatedParentSession.input_type)) {
        inputType = validatedParentSession.input_type;
      }
    }
  }

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const forensics = runDeterministicForensics({
          inputType,
          text,
          hasScreenshot: Boolean(imageBase64),
          clarificationReply,
        });

        controller.enqueue(sseChunk({ type: "agent_plan", plan: forensics.agentPlan }));

        // Step 1: deterministic_extractor (masking, HMAC-SHA256, PII redaction, annotatedSegments)
        controller.enqueue(
          sseChunk({
            type: "tool_start",
            tool: "deterministic_extractor",
            label: "Ekstrak & samarkan target",
          }),
        );
        const toolTraces: ToolTraceItem[] = [forensics.extractorTrace];
        controller.enqueue(sseChunk({ type: "tool_result", trace: forensics.extractorTrace }));

        // Step 2: Autonomous AI Agent Loop (Native Function Calling + Skills)
        const agentRes = await runAgenticForensicsLoop({
          inputType,
          rawText: text,
          clarificationReply,
          isDemo,
          forensics,
          supabase,
          imageBase64,
          imageMimeType,
          onToolStart: (tool, label) => {
            controller.enqueue(sseChunk({ type: "tool_start", tool, label }));
          },
          onToolResult: (trace) => {
            toolTraces.push(trace);
            controller.enqueue(sseChunk({ type: "tool_result", trace }));
          },
        });

        let similarCount = agentRes.similarCount;
        let duplicateCandidate = agentRes.duplicateCandidate;
        let suggestedDuplicateOfId = agentRes.suggestedDuplicateOfId;

        if (
          agentRes.status === "needs_clarification" ||
          (agentRes.status === "failed" && forensics.needsClarification)
        ) {
          const clarificationQuestions =
            agentRes.clarificationQuestions.length > 0
              ? agentRes.clarificationQuestions
              : forensics.clarificationQuestions;

          if (agentRes.status === "failed") {
            const clarifyTrace: ToolTraceItem = {
              tool: "adaptive_clarification_gate",
              status: "waiting_human",
              durationMs: 2,
              summary: "Butuh konteks singkat pengguna sebelum skor final ditetapkan.",
            };
            toolTraces.push(clarifyTrace);
            controller.enqueue(sseChunk({ type: "tool_result", trace: clarifyTrace }));
          }

          const clarifyMode: AnalysisMode =
            agentRes.status === "needs_clarification" ? "gemini_agent" : "fallback_deterministic";
          const sessionId = randomUUID();
          const createdAt = new Date().toISOString();
          const summaryExcerpt = `Target ${forensics.maskedIdentifier} belum memiliki konteks kronologi yang cukup.`;
          const publicSummary = `Pemeriksaan target ${forensics.maskedIdentifier} menunggu klarifikasi konteks tambahan.`;
          const agentReasoning =
            "Input hanya berupa nomor atau rekening tanpa kronologi, tautan, atau tangkapan layar sehingga AI Agent menahan skor (insufficient_data).";

          const { error: clarifyInsertError } = await supabase.from("check_sessions").insert({
            id: sessionId,
            parent_check_id: parentCheckId,
            user_id: authUserId,
            guest_session_hash: guestSessionHash,
            input_type: inputType,
            masked_identifier: forensics.maskedIdentifier,
            identifier_hash: forensics.identifierHash,
            summary_excerpt: summaryExcerpt,
            public_summary: publicSummary,
            category: "unknown",
            needs_clarification: true,
            clarification_questions: clarificationQuestions,
            risk_score: null,
            risk_level: "insufficient_data",
            indicators: forensics.indicators,
            public_indicators: forensics.publicIndicators,
            agent_plan: forensics.agentPlan,
            agent_reasoning: agentReasoning,
            tool_trace: toolTraces,
            suggested_action: {
              verificationScript:
                "Mohon kirim informasi tambahan mengenai konteks chat atau transaksi sebelum transfer.",
              recommendedBankChannel: forensics.recommendedBankChannel,
            },
            analysis_mode: clarifyMode,
            suggested_duplicate_of_id: suggestedDuplicateOfId,
            session_status: "needs_clarification",
            is_demo: isDemo,
          });

          if (clarifyInsertError) {
            console.error(
              "[/api/checks] insert check_sessions (needs_clarification) failed:",
              clarifyInsertError.message,
            );
          }

          const result: WorkbenchAnalysis = {
            id: sessionId,
            parentCheckId,
            inputType,
            maskedIdentifier: forensics.maskedIdentifier,
            summaryExcerpt,
            publicSummary,
            category: "unknown",
            needsClarification: true,
            clarificationQuestions,
            riskScore: null,
            riskLevel: "insufficient_data",
            indicators: forensics.indicators,
            publicIndicators: forensics.publicIndicators,
            agentPlan: forensics.agentPlan,
            agentReasoning,
            toolTrace: toolTraces,
            suggestedAction: {
              verificationScript:
                "Mohon kirim informasi tambahan mengenai konteks chat atau transaksi sebelum transfer.",
              recommendedBankChannel: forensics.recommendedBankChannel,
            },
            analysisMode: clarifyMode,
            sessionStatus: "needs_clarification",
            isDemo,
            createdAt,
            rawInputText: text || screenshotName || "",
            similarCount,
            duplicateCandidate,
            riskFloorApplied: false,
            promptInjectionDetected: forensics.promptInjectionDetected,
            annotatedSegments: forensics.annotatedSegments,
            indicatorDetails: forensics.indicatorDetails,
          };

          controller.enqueue(sseChunk({ type: "needs_clarification", result }));
          controller.close();
          return;
        }

        let analysisMode: AnalysisMode = "gemini_agent";
        let finalCategory: ScamCategory =
          forensics.suggestedCategory === "unknown" ? "other" : forensics.suggestedCategory;
        let finalScore = Math.max(
          forensics.floorScore ?? 55,
          agentRes.liveFloorBoost ?? 0,
        );
        let summaryExcerpt = "Bukti telah dibedah oleh sistem forensik TrustCheck.";
        let publicSummary = redactPublicPii(
          `Terdeteksi sinyal risiko pada target ${forensics.maskedIdentifier}.`,
        );
        let agentReasoning =
          agentRes.liveFloorReason ??
          forensics.riskFloorReason ??
          "Skor dihitung dari kombinasi indikator teknis dan pola tekanan transaksi.";
        let verificationScript =
          "Halo, saya hanya melanjutkan transaksi melalui aplikasi resmi atau rekening bersama (escrow) terverifikasi.";
        let indicators = forensics.indicators;
        let publicIndicators = forensics.publicIndicators;

        if (agentRes.status === "completed" && agentRes.output) {
          finalCategory = agentRes.output.category;
          finalScore = agentRes.output.riskScore;
          summaryExcerpt = agentRes.output.summaryExcerpt;
          publicSummary = redactPublicPii(agentRes.output.publicSummary);
          agentReasoning = agentRes.output.agentReasoning;
          verificationScript = agentRes.output.verificationScript;
          if (agentRes.output.indicators.length > 0) {
            indicators = agentRes.output.indicators;
          }
          if (agentRes.output.publicIndicators.length > 0) {
            publicIndicators = agentRes.output.publicIndicators.map(redactPublicPii);
          }
          const aiTrace: ToolTraceItem = {
            tool: "agent_forensic_synthesis",
            status: "completed",
            durationMs: agentRes.durationMs,
            summary: `AI Agent TrustCheck menilai skor ${finalScore}/100 (${finalCategory}).`,
          };
          toolTraces.push(aiTrace);
          controller.enqueue(sseChunk({ type: "tool_result", trace: aiTrace }));
        } else {
          analysisMode = "fallback_deterministic";
          // Run deterministic skill fallbacks if agent failed before invoking them
          if (forensics.extractedUrls.length > 0 && !toolTraces.some((t) => t.tool === "probe_url_live")) {
            const probeOut = await probeUrlLive(forensics.extractedUrls);
            const probeTrace: ToolTraceItem = {
              tool: "probe_url_live",
              status: "completed",
              durationMs: 12,
              summary: probeOut.summary,
            };
            toolTraces.push(probeTrace);
            controller.enqueue(sseChunk({ type: "tool_result", trace: probeTrace }));
          }
          const combinedFallbackText = [text.trim(), clarificationReply?.trim()]
            .filter(Boolean)
            .join("\n");
          if (combinedFallbackText && !toolTraces.some((t) => t.tool === "analyze_channel_mismatch")) {
            const mismatchOut = analyzeChannelMismatch(combinedFallbackText);
            if (mismatchOut.mismatchDetected && finalScore < 72) {
              finalScore = 72;
            }
            const mismatchTrace: ToolTraceItem = {
              tool: "analyze_channel_mismatch",
              status: "completed",
              durationMs: 4,
              summary: mismatchOut.summary,
            };
            toolTraces.push(mismatchTrace);
            controller.enqueue(sseChunk({ type: "tool_result", trace: mismatchTrace }));
          }
          if (!duplicateCandidate) {
            try {
              const { data: dupRows } = await supabase
                .from("scam_reports")
                .select("id, masked_identifier, similar_count")
                .eq("identifier_hash", forensics.identifierHash)
                .eq("is_demo", isDemo)
                .eq("status", "published_indication")
                .order("similar_count", { ascending: false })
                .limit(1);
              if (dupRows && dupRows.length > 0) {
                similarCount = (dupRows[0].similar_count ?? 1) + 1;
                duplicateCandidate = dupRows[0].masked_identifier;
                suggestedDuplicateOfId = dupRows[0].id;
              }
            } catch {
              // ignore
            }
          }

          const fallbackTrace: ToolTraceItem = {
            tool: "agent_forensic_synthesis",
            status: "failed",
            durationMs: agentRes.durationMs,
            summary: `Fallback deterministik aktif (${agentRes.error || "AI Agent tidak merespons"}).`,
          };
          toolTraces.push(fallbackTrace);
          controller.enqueue(sseChunk({ type: "tool_result", trace: fallbackTrace }));
        }

        const effectiveRiskFloorApplied =
          forensics.riskFloorApplied || Boolean(agentRes.liveFloorBoost);
        const effectiveRiskFloorReason =
          agentRes.liveFloorReason ?? forensics.riskFloorReason;

        const finalRiskLevel: RiskLevel =
          finalScore >= 70 ? "high" : finalScore >= 40 ? "medium" : "low";

        const sessionId = randomUUID();
        const createdAt = new Date().toISOString();
        const suggestedAction = {
          verificationScript,
          recommendedBankChannel: forensics.recommendedBankChannel,
        };

        const { error: insertError } = await supabase.from("check_sessions").insert({
          id: sessionId,
          parent_check_id: parentCheckId,
          user_id: authUserId,
          guest_session_hash: guestSessionHash,
          input_type: inputType,
          masked_identifier: forensics.maskedIdentifier,
          identifier_hash: forensics.identifierHash,
          summary_excerpt: summaryExcerpt,
          public_summary: publicSummary,
          category: finalCategory,
          needs_clarification: false,
          clarification_questions: [],
          risk_score: finalScore,
          risk_level: finalRiskLevel,
          indicators,
          public_indicators: publicIndicators,
          agent_plan: forensics.agentPlan,
          agent_reasoning: agentReasoning,
          tool_trace: toolTraces,
          suggested_action: suggestedAction,
          analysis_mode: analysisMode,
          suggested_duplicate_of_id: suggestedDuplicateOfId,
          session_status: "checked",
          is_demo: isDemo,
        });

        if (insertError) {
          console.error(
            "[/api/checks] insert check_sessions (checked) failed:",
            insertError.message,
          );
        } else if (
          validatedParentSession &&
          (validatedParentSession.session_status === "needs_clarification" ||
            validatedParentSession.needs_clarification)
        ) {
          // Resolve parent clarification session while satisfying check_sessions_score_consistency
          const { error: parentUpdateError } = await supabase
            .from("check_sessions")
            .update({
              session_status: "checked",
              needs_clarification: false,
              risk_score: finalScore,
              risk_level: finalRiskLevel,
              ...(validatedParentSession.category === "unknown"
                ? { category: finalCategory }
                : {}),
            })
            .eq("id", validatedParentSession.id);

          if (parentUpdateError) {
            console.error(
              "[/api/checks] failed to update parent check_session:",
              parentUpdateError.message,
            );
          }
        }

        const result: WorkbenchAnalysis = {
          id: sessionId,
          parentCheckId,
          inputType,
          maskedIdentifier: forensics.maskedIdentifier,
          summaryExcerpt,
          publicSummary,
          category: finalCategory,
          needsClarification: false,
          clarificationQuestions: [],
          riskScore: finalScore,
          riskLevel: finalRiskLevel,
          indicators,
          publicIndicators,
          agentPlan: forensics.agentPlan,
          agentReasoning,
          toolTrace: toolTraces,
          suggestedAction,
          analysisMode,
          sessionStatus: "checked",
          isDemo,
          createdAt,
          rawInputText: [text, clarificationReply].filter(Boolean).join("\n") || screenshotName || "",
          similarCount,
          duplicateCandidate,
          riskFloorApplied: effectiveRiskFloorApplied,
          riskFloorReason: effectiveRiskFloorReason,
          promptInjectionDetected: forensics.promptInjectionDetected,
          annotatedSegments: forensics.annotatedSegments,
          indicatorDetails: forensics.indicatorDetails,
        };

        controller.enqueue(sseChunk({ type: "final_result", result }));
        controller.close();
      } catch (err) {
        controller.enqueue(
          sseChunk({
            type: "error",
            message: err instanceof Error ? err.message : "Terjadi kesalahan saat membedah bukti.",
          }),
        );
        controller.close();
      }
    },
  });

  const headers = new Headers({
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
  });
  if (shouldSetGuestCookie && guestToken) {
    headers.append(
      "Set-Cookie",
      buildCookieHeader("tc_guest_session", guestToken, 2592000, true),
    );
  }

  return new Response(stream, { status: 200, headers });
}
