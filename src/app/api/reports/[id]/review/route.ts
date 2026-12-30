import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createClient, createServiceRoleClient } from "@/lib/supabase/server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type ReviewDecision =
  | "approve_publish"
  | "merge_duplicate"
  | "dismiss_false_positive";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    if (!UUID_REGEX.test(id)) {
      return NextResponse.json(
        { error: "ID laporan tidak valid." },
        { status: 400 },
      );
    }

    const body = (await req.json()) as {
      decision?: ReviewDecision;
      duplicateOfId?: string | null;
      note?: string;
      demoRole?: "guest" | "demo_user" | "demo_moderator";
    };

    const decision = body.decision;
    if (
      decision !== "approve_publish" &&
      decision !== "merge_duplicate" &&
      decision !== "dismiss_false_positive"
    ) {
      return NextResponse.json(
        { error: "Keputusan moderasi tidak valid." },
        { status: 400 },
      );
    }

    let authUserId: string | null = null;
    try {
      const authClient = await createClient();
      const { data } = await authClient.auth.getUser();
      authUserId = data.user?.id ?? null;
    } catch {
      authUserId = null;
    }

    if (body.demoRole !== "demo_moderator" && !authUserId) {
      return NextResponse.json(
        { error: "Akses moderasi memerlukan peran Moderator atau Demo Moderator." },
        { status: 403 },
      );
    }

    const supabase = createServiceRoleClient();
    const { data: report, error: fetchErr } = await supabase
      .from("scam_reports")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchErr || !report) {
      return NextResponse.json(
        { error: "Laporan tidak ditemukan." },
        { status: 404 },
      );
    }

    if (body.demoRole === "demo_moderator" && !report.is_demo) {
      return NextResponse.json(
        { error: "Demo Moderator hanya dapat memoderasi data sandbox demo." },
        { status: 403 },
      );
    }

    let nextStatus:
      | "published_indication"
      | "merged_duplicate"
      | "dismissed" = "published_indication";
    let duplicateOfId: string | null = report.duplicate_of_id;

    if (decision === "approve_publish") {
      nextStatus = "published_indication";
    } else if (decision === "dismiss_false_positive") {
      nextStatus = "dismissed";
    } else if (decision === "merge_duplicate") {
      nextStatus = "merged_duplicate";
      let targetParentId = body.duplicateOfId ?? report.duplicate_of_id;
      if (!targetParentId) {
        const { data: publishedMatch } = await supabase
          .from("scam_reports")
          .select("id, similar_count")
          .eq("status", "published_indication")
          .neq("id", id)
          .limit(1)
          .maybeSingle();
        targetParentId = publishedMatch?.id ?? null;
      }
      if (targetParentId && UUID_REGEX.test(targetParentId)) {
        duplicateOfId = targetParentId;
        const { data: parentRow } = await supabase
          .from("scam_reports")
          .select("similar_count")
          .eq("id", targetParentId)
          .maybeSingle();
        if (parentRow) {
          await supabase
            .from("scam_reports")
            .update({ similar_count: (parentRow.similar_count ?? 1) + 1 })
            .eq("id", targetParentId);
        }
      }
    }

    const { error: updateErr } = await supabase
      .from("scam_reports")
      .update({
        status: nextStatus,
        duplicate_of_id: duplicateOfId,
      })
      .eq("id", id);

    if (updateErr) {
      return NextResponse.json(
        { error: updateErr.message },
        { status: 500 },
      );
    }

    await supabase.from("audit_actions").insert({
      report_id: id,
      check_session_id: report.check_session_id,
      actor_id: authUserId,
      actor_role: body.demoRole === "demo_moderator" ? "demo_moderator" : "moderator",
      decision,
      note: body.note?.trim() || null,
      is_demo: report.is_demo,
    });

    const { count } = await supabase
      .from("scam_reports")
      .select("id", { head: true, count: "exact" })
      .eq("status", "pending_review");

    return NextResponse.json({
      ok: true,
      id,
      status: nextStatus,
      duplicateOfId,
      pendingModerationCount: count ?? 0,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memproses moderasi." },
      { status: 500 },
    );
  }
}
