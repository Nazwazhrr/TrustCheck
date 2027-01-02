import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { resolveActorContext } from "@/lib/security/actor";
import { createServiceRoleClient } from "@/lib/supabase/server";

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

    const actor = await resolveActorContext(req);
    if (!actor.isModerator) {
      return NextResponse.json(
        {
          error:
            "Akses moderasi memerlukan peran Moderator atau Demo Moderator.",
        },
        { status: 403 },
      );
    }

    const body = (await req.json()) as {
      decision?: ReviewDecision;
      duplicateOfId?: string | null;
      note?: string;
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

    if (actor.effectiveRole === "demo_moderator" && report.is_demo !== true) {
      return NextResponse.json(
        { error: "Demo Moderator hanya dapat memoderasi data sandbox demo." },
        { status: 403 },
      );
    }

    // Prevent double moderation transitions
    if (report.status !== "pending_review") {
      return NextResponse.json(
        {
          error: `Laporan ini sudah diproses dengan status "${report.status}" dan tidak dapat dimoderasi ulang.`,
          currentStatus: report.status,
        },
        { status: 409 },
      );
    }

    let nextStatus:
      | "published_indication"
      | "merged_duplicate"
      | "dismissed" = "published_indication";
    let duplicateOfId: string | null = report.duplicate_of_id;
    let parentToIncrement: { id: string; similar_count: number } | null = null;

    if (decision === "approve_publish") {
      nextStatus = "published_indication";
    } else if (decision === "dismiss_false_positive") {
      nextStatus = "dismissed";
    } else if (decision === "merge_duplicate") {
      nextStatus = "merged_duplicate";
      const requestedParentId = body.duplicateOfId?.trim() || null;

      if (requestedParentId) {
        if (!UUID_REGEX.test(requestedParentId) || requestedParentId === id) {
          return NextResponse.json(
            { error: "ID laporan induk duplikat tidak valid." },
            { status: 400 },
          );
        }

        const { data: explicitParent } = await supabase
          .from("scam_reports")
          .select("id, similar_count")
          .eq("id", requestedParentId)
          .eq("status", "published_indication")
          .eq("is_demo", report.is_demo)
          .neq("id", id)
          .maybeSingle();

        if (!explicitParent) {
          return NextResponse.json(
            {
              error:
                "Laporan induk duplikat tidak ditemukan, belum terpublikasi, atau berbeda cakupan demo/produksi.",
            },
            { status: 400 },
          );
        }

        parentToIncrement = {
          id: explicitParent.id,
          similar_count: explicitParent.similar_count ?? 1,
        };
      } else {
        // Only match a published parent with the exact same identifier_hash and is_demo scope
        const { data: hashMatch } = await supabase
          .from("scam_reports")
          .select("id, similar_count")
          .eq("status", "published_indication")
          .eq("is_demo", report.is_demo)
          .eq("identifier_hash", report.identifier_hash)
          .neq("id", id)
          .order("created_at", { ascending: true })
          .limit(1)
          .maybeSingle();

        if (!hashMatch) {
          return NextResponse.json(
            {
              error:
                "Tidak ditemukan laporan induk terpublikasi dengan target yang sama pada cakupan ini. Pilih laporan induk yang valid atau gunakan Approve / Tolak.",
            },
            { status: 400 },
          );
        }

        parentToIncrement = {
          id: hashMatch.id,
          similar_count: hashMatch.similar_count ?? 1,
        };
      }

      duplicateOfId = parentToIncrement.id;
    }

    // Optimistic concurrency guard: only transition while still pending_review
    const { data: updatedRows, error: updateErr } = await supabase
      .from("scam_reports")
      .update({
        status: nextStatus,
        duplicate_of_id: duplicateOfId,
      })
      .eq("id", id)
      .eq("status", "pending_review")
      .select("id");

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    if (!updatedRows || updatedRows.length === 0) {
      return NextResponse.json(
        {
          error:
            "Laporan ini baru saja diproses oleh moderator lain dan tidak dapat dimoderasi ulang.",
        },
        { status: 409 },
      );
    }

    if (parentToIncrement) {
      await supabase
        .from("scam_reports")
        .update({ similar_count: parentToIncrement.similar_count + 1 })
        .eq("id", parentToIncrement.id)
        .eq("is_demo", report.is_demo);
    }

    const moderatorNote = body.note?.trim() || null;
    const auditActorRole =
      actor.effectiveRole === "demo_moderator" ? "demo_moderator" : "moderator";

    await supabase.from("audit_actions").insert({
      report_id: id,
      check_session_id: report.check_session_id,
      actor_id: actor.authUserId,
      actor_role: auditActorRole,
      decision,
      note: moderatorNote,
      is_demo: report.is_demo,
    });

    // Non-blocking PII-free webhook notification after moderation decision
    const discordUrl = process.env.DISCORD_WEBHOOK_URL?.trim();
    if (discordUrl) {
      const reportCode = `RPT-${id.slice(0, 8).toUpperCase()}`;
      const scopeTag = report.is_demo ? " · DEMO" : "";
      void fetch(discordUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(2500),
        body: JSON.stringify({
          content: `**[TrustCheck Moderasi ${reportCode}${scopeTag}]** Keputusan: \`${decision}\` → \`${nextStatus}\` oleh \`${auditActorRole}\` | Kategori: \`${report.category}\` (${report.risk_score}/100) | Target: \`${report.masked_identifier}\`.`,
        }),
      }).catch(() => {});
    }

    const { count } = await supabase
      .from("scam_reports")
      .select("id", { head: true, count: "exact" })
      .eq("status", "pending_review")
      .eq("is_demo", report.is_demo);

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
