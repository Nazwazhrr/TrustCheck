import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { resolveActorContext } from "@/lib/security/actor";
import { createServiceRoleClient } from "@/lib/supabase/server";

type StatsScope = "demo" | "production" | "all";

function parseScopeParam(raw: string | null): StatsScope | null {
  if (raw === "demo" || raw === "production" || raw === "all") {
    return raw;
  }
  return null;
}

export async function GET(req: NextRequest) {
  try {
    const requestedScope = parseScopeParam(
      req.nextUrl.searchParams.get("scope"),
    );
    const actor = await resolveActorContext(req);

    let reportScope: StatsScope;
    let pendingScope: StatsScope;

    if (requestedScope) {
      reportScope = requestedScope;
      pendingScope = requestedScope;
    } else if (
      actor.effectiveRole === "demo_user" ||
      actor.effectiveRole === "demo_moderator"
    ) {
      reportScope = "demo";
      pendingScope = "demo";
    } else if (actor.effectiveRole === "moderator") {
      reportScope = "all";
      pendingScope = "all";
    } else {
      reportScope = "all";
      pendingScope = actor.isDemo ? "demo" : "all";
    }

    const supabase = createServiceRoleClient();

    const buildReportCountQuery = (status: string, scope: StatsScope) => {
      const base = supabase
        .from("scam_reports")
        .select("id", { head: true, count: "exact" })
        .eq("status", status);

      if (scope === "demo") return base.eq("is_demo", true);
      if (scope === "production") return base.eq("is_demo", false);
      return base;
    };

    const [pendingRes, publishedRes, mergedRes, dismissedRes, patternsRes] =
      await Promise.all([
        buildReportCountQuery("pending_review", pendingScope),
        buildReportCountQuery("published_indication", reportScope),
        buildReportCountQuery("merged_duplicate", reportScope),
        buildReportCountQuery("dismissed", reportScope),
        supabase
          .from("scam_patterns")
          .select("id", { head: true, count: "exact" }),
      ]);

    return NextResponse.json(
      {
        ok: true,
        pendingModerationCount: pendingRes.count ?? 0,
        publishedCount: publishedRes.count ?? 0,
        mergedCount: mergedRes.count ?? 0,
        dismissedCount: dismissedRes.count ?? 0,
        patternsCount: patternsRes.count ?? 0,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        pendingModerationCount: 0,
        publishedCount: 0,
        mergedCount: 0,
        dismissedCount: 0,
        patternsCount: 0,
        error: err instanceof Error ? err.message : "Failed to load stats",
      },
      { status: 500 },
    );
  }
}
