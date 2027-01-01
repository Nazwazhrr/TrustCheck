import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { resolveActorContext } from "@/lib/security/actor";
import { hashIdentifier } from "@/lib/security/hmac";
import { createServiceRoleClient } from "@/lib/supabase/server";

const VALID_STATUSES = new Set([
  "needs_clarification",
  "checked",
  "submitted_report",
  "marked_safe",
  "emergency_triggered",
]);

const VALID_CATEGORIES = new Set([
  "phishing_link",
  "apk_malware",
  "marketplace_fraud",
  "fake_cs",
  "investment_scam",
  "other",
  "unknown",
]);

const VALID_INPUT_TYPES = new Set([
  "url",
  "phone",
  "bank_account",
  "message",
  "screenshot",
]);

const VALID_RISK_LEVELS = new Set([
  "insufficient_data",
  "low",
  "medium",
  "high",
]);

const BANK_HASH_PREFIXES = [
  "bca",
  "bri",
  "bni",
  "mandiri",
  "e-wallet",
  "bsi",
  "cimb",
  "dana",
  "ovo",
  "gopay",
  "shopeepay",
];

interface StatusCounts {
  all: number;
  needs_clarification: number;
  checked: number;
  submitted_report: number;
  marked_safe: number;
  emergency_triggered: number;
}

interface ReportSummaryRow {
  id: string;
  check_session_id: string | null;
  status: string;
  official_report_draft: string | null;
  webhook_dispatched: boolean;
  similar_count: number;
}

function emptyCounts(): StatusCounts {
  return {
    all: 0,
    needs_clarification: 0,
    checked: 0,
    submitted_report: 0,
    marked_safe: 0,
    emergency_triggered: 0,
  };
}

function sanitizePostgrestTerm(raw: string): string {
  return raw
    .replace(/[,()%*\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function buildCandidateHashes(query: string): string[] {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const candidates = new Set<string>();
  try {
    candidates.add(hashIdentifier(trimmed));

    const digits = trimmed.replace(/\D/g, "");
    if (digits.length >= 6) {
      candidates.add(hashIdentifier(digits));
      for (const bank of BANK_HASH_PREFIXES) {
        candidates.add(hashIdentifier(`${bank}:${digits}`));
      }
    }
  } catch {
    // Skip HMAC hashing if IDENTIFIER_HMAC_SECRET is unavailable
  }

  return Array.from(candidates);
}

export async function GET(req: NextRequest) {
  try {
    const params = req.nextUrl.searchParams;
    const statusFilter = params.get("status") || "all";
    const categoryFilter = params.get("category") || "all";
    const inputTypeFilter = params.get("inputType") || "all";
    const riskLevelFilter = params.get("riskLevel") || "all";
    const scopeParam = params.get("scope") || "all";
    const rawQ = (params.get("q") || "").trim();

    const parsedLimit = Number.parseInt(params.get("limit") || "30", 10);
    const limit = Number.isFinite(parsedLimit)
      ? Math.min(100, Math.max(1, parsedLimit))
      : 30;
    const parsedOffset = Number.parseInt(params.get("offset") || "0", 10);
    const offset = Number.isFinite(parsedOffset) ? Math.max(0, parsedOffset) : 0;

    const actor = await resolveActorContext(req);

    // Strict actor isolation: guests without cookie never see demo or foreign records
    if (
      (actor.effectiveRole === "guest" && !actor.guestSessionHash) ||
      ((actor.effectiveRole === "user" || actor.effectiveRole === "moderator") && !actor.authUserId)
    ) {
      return NextResponse.json({
        ok: true,
        items: [],
        counts: emptyCounts(),
        total: 0,
        limit,
        offset,
        effectiveRole: actor.effectiveRole,
        isDemo: actor.isDemo,
      });
    }

    const supabase = createServiceRoleClient();

    let listQuery = supabase
      .from("check_sessions")
      .select(
        "id, parent_check_id, input_type, masked_identifier, summary_excerpt, public_summary, category, needs_clarification, clarification_questions, risk_score, risk_level, indicators, public_indicators, agent_plan, agent_reasoning, tool_trace, suggested_action, analysis_mode, session_status, is_demo, created_at",
        { count: "exact" },
      );

    let countsQuery = supabase
      .from("check_sessions")
      .select("session_status");

    // Apply strict actor/scope isolation identically to both list & counts queries
    if (actor.effectiveRole === "user" || actor.effectiveRole === "moderator") {
      const uid = actor.authUserId as string;
      listQuery = listQuery.eq("user_id", uid);
      countsQuery = countsQuery.eq("user_id", uid);
      if (scopeParam === "demo") {
        listQuery = listQuery.eq("is_demo", true);
        countsQuery = countsQuery.eq("is_demo", true);
      } else if (scopeParam === "production") {
        listQuery = listQuery.eq("is_demo", false);
        countsQuery = countsQuery.eq("is_demo", false);
      }
    } else if (
      actor.effectiveRole === "demo_user" ||
      actor.effectiveRole === "demo_moderator"
    ) {
      const demoOwnerClauses = ["user_id.is.null"];
      if (actor.guestSessionHash) {
        demoOwnerClauses.push(`guest_session_hash.eq.${actor.guestSessionHash}`);
      }
      if (actor.authUserId) {
        demoOwnerClauses.push(`user_id.eq.${actor.authUserId}`);
      }
      const demoOwnerOr = demoOwnerClauses.join(",");
      listQuery = listQuery.eq("is_demo", true).or(demoOwnerOr);
      countsQuery = countsQuery.eq("is_demo", true).or(demoOwnerOr);
    } else {
      // Guest with valid session cookie: strictly own non-demo sessions only
      const guestHash = actor.guestSessionHash as string;
      listQuery = listQuery.eq("guest_session_hash", guestHash).eq("is_demo", false);
      countsQuery = countsQuery.eq("guest_session_hash", guestHash).eq("is_demo", false);
    }

    if (statusFilter !== "all" && VALID_STATUSES.has(statusFilter)) {
      listQuery = listQuery.eq("session_status", statusFilter);
    }
    if (categoryFilter !== "all" && VALID_CATEGORIES.has(categoryFilter)) {
      listQuery = listQuery.eq("category", categoryFilter);
    }
    if (inputTypeFilter !== "all" && VALID_INPUT_TYPES.has(inputTypeFilter)) {
      listQuery = listQuery.eq("input_type", inputTypeFilter);
    }
    if (riskLevelFilter !== "all" && VALID_RISK_LEVELS.has(riskLevelFilter)) {
      listQuery = listQuery.eq("risk_level", riskLevelFilter);
    }

    if (rawQ) {
      const safeTerm = sanitizePostgrestTerm(rawQ);
      const hashes = buildCandidateHashes(rawQ);
      const searchClauses: string[] = [];
      if (safeTerm) {
        searchClauses.push(`masked_identifier.ilike.%${safeTerm}%`);
        searchClauses.push(`summary_excerpt.ilike.%${safeTerm}%`);
        searchClauses.push(`public_summary.ilike.%${safeTerm}%`);
      }
      if (hashes.length > 0) {
        searchClauses.push(`identifier_hash.in.(${hashes.join(",")})`);
      }
      if (searchClauses.length > 0) {
        listQuery = listQuery.or(searchClauses.join(","));
      }
    }

    listQuery = listQuery
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    const [{ data: sessions, count: totalCount, error }, { data: statusRows, error: countsError }] =
      await Promise.all([listQuery, countsQuery]);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const counts = emptyCounts();
    if (!countsError && statusRows) {
      for (const row of statusRows) {
        counts.all += 1;
        const st = row.session_status as keyof StatusCounts;
        if (st !== "all" && st in counts) {
          counts[st] += 1;
        }
      }
    }

    const sessionIds = (sessions ?? []).map((s) => s.id);
    const reportBySessionId: Record<string, ReportSummaryRow> = {};

    if (sessionIds.length > 0) {
      const { data: reports, error: reportsError } = await supabase
        .from("scam_reports")
        .select("id, check_session_id, status, official_report_draft, webhook_dispatched, similar_count")
        .in("check_session_id", sessionIds);

      if (reportsError) {
        console.error("[/api/history] scam_reports join error:", reportsError.message);
      } else {
        for (const r of (reports ?? []) as ReportSummaryRow[]) {
          if (r.check_session_id) {
            reportBySessionId[r.check_session_id] = r;
          }
        }
      }
    }

    const items = (sessions ?? []).map((s) => {
      const report = reportBySessionId[s.id] ?? null;
      return {
        ...s,
        report_id: report?.id ?? null,
        report_status: report?.status ?? null,
        official_report_draft: report?.official_report_draft ?? null,
        webhook_dispatched: report?.webhook_dispatched ?? false,
        similar_count: report?.similar_count ?? null,
      };
    });

    return NextResponse.json({
      ok: true,
      items,
      counts,
      total: totalCount ?? items.length,
      limit,
      offset,
      effectiveRole: actor.effectiveRole,
      isDemo: actor.isDemo,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memuat riwayat." },
      { status: 500 },
    );
  }
}
