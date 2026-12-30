import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { hashIdentifier } from "@/lib/security/hmac";
import { createClient, createServiceRoleClient } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  try {
    const statusFilter = req.nextUrl.searchParams.get("status") || "all";
    const demoRole = req.nextUrl.searchParams.get("demoRole") || "guest";

    const cookieStore = await cookies();
    const guestToken = cookieStore.get("tc_guest_session")?.value;
    const guestSessionHash = guestToken ? hashIdentifier(guestToken) : null;

    let authUserId: string | null = null;
    try {
      const authClient = await createClient();
      const { data } = await authClient.auth.getUser();
      authUserId = data.user?.id ?? null;
    } catch {
      authUserId = null;
    }

    if (!authUserId && !guestSessionHash && demoRole === "guest") {
      return NextResponse.json({ ok: true, items: [] });
    }

    const supabase = createServiceRoleClient();
    let query = supabase
      .from("check_sessions")
      .select(
        "id, parent_check_id, input_type, masked_identifier, summary_excerpt, public_summary, category, needs_clarification, risk_score, risk_level, agent_reasoning, tool_trace, suggested_action, analysis_mode, session_status, is_demo, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(30);

    if (authUserId) {
      query = query.eq("user_id", authUserId);
    } else if (guestSessionHash) {
      query = query.eq("guest_session_hash", guestSessionHash);
    } else {
      query = query.eq("is_demo", true);
    }

    if (statusFilter !== "all") {
      query = query.eq("session_status", statusFilter);
    }

    const { data: sessions, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const sessionIds = (sessions ?? []).map((s) => s.id);
    let draftBySessionId: Record<string, string | null> = {};
    if (sessionIds.length > 0) {
      const { data: reports } = await supabase
        .from("scam_reports")
        .select("check_session_id, official_report_draft")
        .in("check_session_id", sessionIds);
      draftBySessionId = Object.fromEntries(
        (reports ?? []).map((r) => [
          r.check_session_id,
          r.official_report_draft,
        ]),
      );
    }

    const items = (sessions ?? []).map((s) => ({
      ...s,
      official_report_draft: draftBySessionId[s.id] ?? null,
    }));

    return NextResponse.json({ ok: true, items });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memuat riwayat." },
      { status: 500 },
    );
  }
}
