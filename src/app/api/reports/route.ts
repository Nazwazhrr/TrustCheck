import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { hashIdentifier } from "@/lib/security/hmac";
import { redactPublicPii } from "@/lib/security/redactor";
import { createClient, createServiceRoleClient } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  try {
    const params = req.nextUrl.searchParams;
    const mode = params.get("mode") || "public";
    const scope = params.get("scope") || "all";
    const category = params.get("category") || "all";
    const q = (params.get("q") || "").trim();
    const status = params.get("status") || "pending_review";
    const demoRole = params.get("demoRole") || "guest";

    const supabase = createServiceRoleClient();

    if (mode === "moderation") {
      let authUserId: string | null = null;
      try {
        const authClient = await createClient();
        const { data } = await authClient.auth.getUser();
        authUserId = data.user?.id ?? null;
      } catch {
        authUserId = null;
      }

      if (demoRole !== "demo_moderator" && !authUserId) {
        return NextResponse.json(
          { error: "Akses antrean moderasi memerlukan peran Moderator / Demo Moderator." },
          { status: 403 },
        );
      }

      let modQuery = supabase
        .from("scam_reports")
        .select(
          "id, check_session_id, input_type, masked_identifier, summary_excerpt, public_summary, official_report_draft, user_note, evidence_image_path, category, risk_score, risk_level, indicators, public_indicators, agent_reasoning, tool_trace, status, duplicate_of_id, similar_count, webhook_dispatched, is_demo, created_at, updated_at",
        )
        .order("created_at", { ascending: false })
        .limit(40);

      if (demoRole === "demo_moderator") {
        modQuery = modQuery.eq("is_demo", true);
      }
      if (status !== "all") {
        modQuery = modQuery.eq("status", status);
      }

      const { data: rows, error } = await modQuery;
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ ok: true, items: rows ?? [] });
    }

    // Public safe read from public_scam_reports view (0% raw PII)
    let pubQuery = supabase
      .from("public_scam_reports")
      .select(
        "id, input_type, masked_identifier, public_summary, category, risk_score, risk_level, public_indicators, similar_count, is_demo, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(40);

    if (scope === "demo") {
      pubQuery = pubQuery.eq("is_demo", true);
    } else if (scope === "production") {
      pubQuery = pubQuery.eq("is_demo", false);
    }

    if (category !== "all") {
      pubQuery = pubQuery.eq("category", category);
    }

    if (q) {
      const normalizedDigits = q.replace(/\D/g, "");
      const candidateHashes = [hashIdentifier(q.toLowerCase())];
      if (normalizedDigits.length >= 6) {
        candidateHashes.push(hashIdentifier(normalizedDigits));
      }

      const { data: hmacMatches } = await supabase
        .from("scam_reports")
        .select("id")
        .eq("status", "published_indication")
        .in("identifier_hash", candidateHashes)
        .limit(20);

      const matchedIds = (hmacMatches ?? []).map((r) => r.id);
      const safePattern = q.replace(/[%_,()]/g, "");
      const orParts = [
        `masked_identifier.ilike.%${safePattern}%`,
        `public_summary.ilike.%${safePattern}%`,
      ];
      if (matchedIds.length > 0) {
        orParts.unshift(`id.in.(${matchedIds.join(",")})`);
      }
      pubQuery = pubQuery.or(orParts.join(","));
    }

    const { data: publicRows, error: pubError } = await pubQuery;
    if (pubError) {
      return NextResponse.json({ error: pubError.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, items: publicRows ?? [] });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memuat laporan." },
      { status: 500 },
    );
  }
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type ReportDecision =
  | "submit_report"
  | "mark_safe_false_positive"
  | "trigger_emergency_mode";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      checkSessionId?: string;
      decision?: ReportDecision;
      userNote?: string;
      demoRole?: "guest" | "demo_user" | "demo_moderator";
    };

    const checkSessionId = body.checkSessionId?.trim() || "";
    const decision = body.decision ?? "submit_report";
    const userNote = body.userNote?.trim() || null;

    if (!UUID_REGEX.test(checkSessionId)) {
      return NextResponse.json(
        { error: "Sesi pemeriksaan tidak valid atau masih berupa pratinjau lokal. Jalankan Bedah Bukti terlebih dahulu." },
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

    const actorRole =
      body.demoRole === "demo_moderator"
        ? "demo_moderator"
        : body.demoRole === "demo_user"
          ? "user"
          : authUserId
            ? "user"
            : "guest";

    const supabase = createServiceRoleClient();

    const { data: session, error: sessionErr } = await supabase
      .from("check_sessions")
      .select("*")
      .eq("id", checkSessionId)
      .single();

    if (sessionErr || !session) {
      return NextResponse.json(
        { error: "Sesi pemeriksaan tidak ditemukan di database." },
        { status: 404 },
      );
    }

    if (decision === "mark_safe_false_positive") {
      await supabase
        .from("check_sessions")
        .update({ session_status: "marked_safe" })
        .eq("id", checkSessionId);

      await supabase.from("audit_actions").insert({
        check_session_id: checkSessionId,
        actor_id: authUserId,
        actor_role: actorRole,
        decision: "mark_safe_false_positive",
        note: userNote,
        is_demo: session.is_demo,
      });

      return NextResponse.json({ ok: true, status: "marked_safe" });
    }

    if (decision === "trigger_emergency_mode") {
      await supabase
        .from("check_sessions")
        .update({ session_status: "emergency_triggered" })
        .eq("id", checkSessionId);

      await supabase.from("audit_actions").insert({
        check_session_id: checkSessionId,
        actor_id: authUserId,
        actor_role: actorRole,
        decision: "trigger_emergency_mode",
        note: userNote,
        is_demo: session.is_demo,
      });

      return NextResponse.json({ ok: true, status: "emergency_triggered" });
    }

    if (session.needs_clarification || session.risk_score === null) {
      return NextResponse.json(
        { error: "Sesi ini masih membutuhkan klarifikasi sebelum dikirim sebagai laporan." },
        { status: 400 },
      );
    }

    // Check if report already exists for this checkSessionId
    const { data: existingReport } = await supabase
      .from("scam_reports")
      .select("id, official_report_draft, webhook_dispatched, created_at")
      .eq("check_session_id", checkSessionId)
      .maybeSingle();

    if (existingReport) {
      const { count } = await supabase
        .from("scam_reports")
        .select("id", { head: true, count: "exact" })
        .eq("status", "pending_review");

      return NextResponse.json({
        ok: true,
        reportId: existingReport.id,
        reportCode: `RPT-${existingReport.id.slice(0, 8).toUpperCase()}`,
        draft: existingReport.official_report_draft,
        webhookDispatched: existingReport.webhook_dispatched,
        webhookTime: new Date(existingReport.created_at).toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
        pendingModerationCount: count ?? 0,
      });
    }

    const reportCode = `RPT-${checkSessionId.slice(0, 8).toUpperCase()}`;
    const draft = [
      `[DRAF LAPORAN INDIKASI — ${reportCode}]`,
      `Kategori: ${session.category} (Skor ${session.risk_score}/100)`,
      `Target Tersamar: ${session.masked_identifier}`,
      `Ringkasan: ${redactPublicPii(session.public_summary)}`,
      userNote ? `Catatan Pelapor: ${redactPublicPii(userNote)}` : null,
      "Catatan: Draf ini siap dilampirkan ke kanal resmi bank terkait atau IASC OJK (157).",
    ]
      .filter(Boolean)
      .join("\n");

    const { data: insertedReport, error: insertErr } = await supabase
      .from("scam_reports")
      .insert({
        check_session_id: checkSessionId,
        reporter_id: authUserId,
        input_type: session.input_type,
        masked_identifier: session.masked_identifier,
        identifier_hash: session.identifier_hash,
        summary_excerpt: session.summary_excerpt,
        public_summary: redactPublicPii(session.public_summary),
        official_report_draft: draft,
        user_note: userNote,
        category: session.category === "unknown" ? "other" : session.category,
        risk_score: session.risk_score,
        risk_level: session.risk_level === "insufficient_data" ? "medium" : session.risk_level,
        indicators: session.indicators,
        public_indicators: session.public_indicators,
        agent_reasoning: session.agent_reasoning,
        tool_trace: session.tool_trace,
        suggested_action: session.suggested_action,
        status: "pending_review",
        duplicate_of_id: session.suggested_duplicate_of_id,
        similar_count: 1,
        webhook_dispatched: false,
        is_demo: session.is_demo,
      })
      .select("id")
      .single();

    if (insertErr || !insertedReport) {
      return NextResponse.json(
        { error: insertErr?.message || "Gagal menyimpan laporan ke Supabase." },
        { status: 500 },
      );
    }

    await supabase
      .from("check_sessions")
      .update({ session_status: "submitted_report" })
      .eq("id", checkSessionId);

    await supabase.from("audit_actions").insert({
      report_id: insertedReport.id,
      check_session_id: checkSessionId,
      actor_id: authUserId,
      actor_role: actorRole,
      decision: "submit_report",
      note: userNote,
      is_demo: session.is_demo,
    });

    // Optional real webhook dispatch if configured
    let webhookDispatched = false;
    const discordUrl = process.env.DISCORD_WEBHOOK_URL?.trim();
    if (discordUrl) {
      try {
        const res = await fetch(discordUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            content: `**[TrustCheck ${reportCode}]** Indikasi \`${session.category}\` (${session.risk_score}/100) — Target: \`${session.masked_identifier}\` menunggu moderasi.`,
          }),
        });
        webhookDispatched = res.ok;
      } catch {
        webhookDispatched = false;
      }
    }

    if (webhookDispatched) {
      await supabase
        .from("scam_reports")
        .update({ webhook_dispatched: true })
        .eq("id", insertedReport.id);

      await supabase.from("audit_actions").insert({
        report_id: insertedReport.id,
        check_session_id: checkSessionId,
        actor_id: authUserId,
        actor_role: actorRole,
        decision: "webhook_dispatched",
        note: "Discord webhook",
        is_demo: session.is_demo,
      });
    }

    const { count } = await supabase
      .from("scam_reports")
      .select("id", { head: true, count: "exact" })
      .eq("status", "pending_review");

    const webhookTime = new Date().toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

    return NextResponse.json({
      ok: true,
      reportId: insertedReport.id,
      reportCode,
      draft,
      webhookDispatched,
      webhookTime,
      pendingModerationCount: count ?? 0,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memproses laporan." },
      { status: 500 },
    );
  }
}
