import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = createServiceRoleClient();

    const [pendingRes, publishedRes, patternsRes] = await Promise.all([
      supabase
        .from("scam_reports")
        .select("id", { head: true, count: "exact" })
        .eq("status", "pending_review"),
      supabase
        .from("scam_reports")
        .select("id", { head: true, count: "exact" })
        .eq("status", "published_indication"),
      supabase
        .from("scam_patterns")
        .select("id", { head: true, count: "exact" }),
    ]);

    return NextResponse.json({
      ok: true,
      pendingModerationCount: pendingRes.count ?? 0,
      publishedCount: publishedRes.count ?? 0,
      patternsCount: patternsRes.count ?? 0,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        pendingModerationCount: 0,
        publishedCount: 0,
        patternsCount: 0,
        error: err instanceof Error ? err.message : "Failed to load stats",
      },
      { status: 500 },
    );
  }
}
