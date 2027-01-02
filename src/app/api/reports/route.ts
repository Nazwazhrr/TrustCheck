import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { resolveActorContext, type ActorContext } from "@/lib/security/actor";
import { hashIdentifier } from "@/lib/security/hmac";
import { redactPublicPii } from "@/lib/security/redactor";
import { createServiceRoleClient } from "@/lib/supabase/server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const MAX_SCREENSHOT_BYTES = 3 * 1024 * 1024;
const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const VALID_REPORT_STATUSES = new Set([
  "pending_review",
  "published_indication",
  "merged_duplicate",
  "dismissed",
]);

const VALID_CATEGORIES = new Set([
  "phishing_link",
  "apk_malware",
  "marketplace_fraud",
  "fake_cs",
  "investment_scam",
  "other",
]);

const COMMON_BANKS = [
  "bca",
  "bri",
  "bni",
  "mandiri",
  "bsi",
  "cimb",
  "dana",
  "ovo",
  "gopay",
  "shopeepay",
  "e-wallet",
] as const;

type ReportDecision =
  | "submit_report"
  | "mark_safe_false_positive"
  | "trigger_emergency_mode";

function toAuditActorRole(
  effectiveRole: ActorContext["effectiveRole"],
): "guest" | "user" | "moderator" | "demo_moderator" {
  if (effectiveRole === "demo_user") return "user";
  return effectiveRole;
}

function buildCandidateHashes(rawQuery: string): string[] {
  const q = rawQuery.trim();
  if (!q) return [];

  const hashes = new Set<string>();
  const lower = q.toLowerCase();
  hashes.add(hashIdentifier(lower));

  const normalizedDigits = q.replace(/\D/g, "");
  if (normalizedDigits.length >= 6) {
    hashes.add(hashIdentifier(normalizedDigits));

    // Indonesian phone prefix variants (08xx <-> 628xx)
    if (normalizedDigits.startsWith("628")) {
      hashes.add(hashIdentifier(`0${normalizedDigits.slice(2)}`));
    } else if (normalizedDigits.startsWith("08")) {
      hashes.add(hashIdentifier(`62${normalizedDigits.slice(1)}`));
    }

    // Bank account HMAC variants (`bank:digits`)
    for (const bank of COMMON_BANKS) {
      hashes.add(hashIdentifier(`${bank}:${normalizedDigits}`));
    }

    // Explicit "<bankName> <digits>" or "<bankName>:<digits>" pattern in query
    const bankMatch = lower.match(/\b([a-z][a-z0-9-]{1,15})\s*[:\-]?\s*\d{6,16}\b/i);
    if (bankMatch?.[1]) {
      hashes.add(hashIdentifier(`${bankMatch[1].toLowerCase()}:${normalizedDigits}`));
    }
  }

  return Array.from(hashes);
}

interface DuplicateCandidateRow {
  id: string;
  masked_identifier: string;
  identifier_hash: string;
  category: string;
  risk_score: number;
  similar_count: number;
  public_summary: string;
  is_demo: boolean;
  created_at: string;
}

interface AuditActionRow {
  id: number;
  report_id: string | null;
  actor_role: string;
  decision: string;
  note: string | null;
  is_demo: boolean;
  created_at: string;
}

export async function GET(req: NextRequest) {
  try {
    const actor = await resolveActorContext(req);
    const params = req.nextUrl.searchParams;
    const mode = params.get("mode") || "public";
    const scope = params.get("scope") || "all";
    const category = params.get("category") || "all";
    const q = (params.get("q") || "").trim();
    const status = params.get("status") || "pending_review";
    const sort = params.get("sort") || "newest";

    const supabase = createServiceRoleClient();

    if (mode === "moderation") {
      if (!actor.isModerator) {
        return NextResponse.json(
          {
            error:
              "Akses antrean moderasi memerlukan peran Moderator atau Demo Moderator.",
          },
          { status: 403 },
        );
      }

      let modQuery = supabase
        .from("scam_reports")
        .select(
          "id, check_session_id, input_type, masked_identifier, identifier_hash, summary_excerpt, public_summary, official_report_draft, user_note, evidence_image_path, category, risk_score, risk_level, indicators, public_indicators, agent_reasoning, tool_trace, status, duplicate_of_id, similar_count, webhook_dispatched, is_demo, created_at, updated_at",
        )
        .limit(50);

      if (sort === "risk_desc") {
        modQuery = modQuery
          .order("risk_score", { ascending: false })
          .order("created_at", { ascending: false });
      } else {
        modQuery = modQuery.order("created_at", { ascending: false });
      }

      // Strictly isolate Demo Moderator to is_demo = true; Real Moderator may choose scope
      let effectiveScope: "demo" | "production" | "all" = "all";
      if (actor.effectiveRole === "demo_moderator" || !actor.isRealModerator) {
        effectiveScope = "demo";
        modQuery = modQuery.eq("is_demo", true);
      } else if (scope === "demo") {
        effectiveScope = "demo";
        modQuery = modQuery.eq("is_demo", true);
      } else if (scope === "production") {
        effectiveScope = "production";
        modQuery = modQuery.eq("is_demo", false);
      }

      if (status !== "all" && VALID_REPORT_STATUSES.has(status)) {
        modQuery = modQuery.eq("status", status);
      }

      if (category !== "all" && VALID_CATEGORIES.has(category)) {
        modQuery = modQuery.eq("category", category);
      }

      if (q) {
        const candidateHashes = buildCandidateHashes(q);
        const safePattern = q.replace(/[%_,()]/g, "");
        const orParts: string[] = [];
        if (safePattern) {
          orParts.push(
            `masked_identifier.ilike.%${safePattern}%`,
            `public_summary.ilike.%${safePattern}%`,
            `summary_excerpt.ilike.%${safePattern}%`,
          );
        }
        if (candidateHashes.length > 0) {
          orParts.unshift(`identifier_hash.in.(${candidateHashes.join(",")})`);
        }
        if (orParts.length > 0) {
          modQuery = modQuery.or(orParts.join(","));
        }
      }

      const { data: rows, error } = await modQuery;
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      const reportRows = rows ?? [];
      const reportIds = reportRows.map((r) => r.id);
      const uniqueHashes = Array.from(
        new Set(
          reportRows
            .map((r) => r.identifier_hash)
            .filter((h): h is string => Boolean(h)),
        ),
      );
      const referencedParentIds = Array.from(
        new Set(
          reportRows
            .map((r) => r.duplicate_of_id)
            .filter((pid): pid is string => Boolean(pid && UUID_REGEX.test(pid))),
        ),
      );

      // Fetch published duplicate candidates matching identifier_hash in the same scope
      let publishedCandidates: DuplicateCandidateRow[] = [];
      if (uniqueHashes.length > 0 || referencedParentIds.length > 0) {
        let dupQuery = supabase
          .from("scam_reports")
          .select(
            "id, masked_identifier, identifier_hash, category, risk_score, similar_count, public_summary, is_demo, created_at",
          )
          .eq("status", "published_indication")
          .order("created_at", { ascending: true })
          .limit(100);

        if (effectiveScope === "demo") {
          dupQuery = dupQuery.eq("is_demo", true);
        } else if (effectiveScope === "production") {
          dupQuery = dupQuery.eq("is_demo", false);
        }

        const dupOrParts: string[] = [];
        if (uniqueHashes.length > 0) {
          dupOrParts.push(`identifier_hash.in.(${uniqueHashes.join(",")})`);
        }
        if (referencedParentIds.length > 0) {
          dupOrParts.push(`id.in.(${referencedParentIds.join(",")})`);
        }
        if (dupOrParts.length > 0) {
          dupQuery = dupQuery.or(dupOrParts.join(","));
        }

        const { data: dupRows } = await dupQuery;
        publishedCandidates = (dupRows ?? []) as DuplicateCandidateRow[];
      }

      // Fetch concise audit_actions history per report
      const auditsByReportId = new Map<string, Omit<AuditActionRow, "report_id">[]>();
      if (reportIds.length > 0) {
        const { data: auditRows } = await supabase
          .from("audit_actions")
          .select("id, report_id, actor_role, decision, note, is_demo, created_at")
          .in("report_id", reportIds)
          .order("created_at", { ascending: false })
          .limit(200);

        for (const audit of (auditRows ?? []) as AuditActionRow[]) {
          if (!audit.report_id) continue;
          const list = auditsByReportId.get(audit.report_id) ?? [];
          list.push({
            id: audit.id,
            actor_role: audit.actor_role,
            decision: audit.decision,
            note: audit.note,
            is_demo: audit.is_demo,
            created_at: audit.created_at,
          });
          auditsByReportId.set(audit.report_id, list);
        }
      }

      const items = reportRows.map((row) => {
        const { identifier_hash: rowHash, ...safeRow } = row;
        const matchingCandidates = publishedCandidates
          .filter(
            (cand) =>
              cand.is_demo === row.is_demo &&
              cand.id !== row.id &&
              (cand.identifier_hash === rowHash ||
                (row.duplicate_of_id && cand.id === row.duplicate_of_id)),
          )
          .map((cand) => ({
            id: cand.id,
            masked_identifier: cand.masked_identifier,
            category: cand.category,
            risk_score: cand.risk_score,
            similar_count: cand.similar_count,
            public_summary: cand.public_summary,
            created_at: cand.created_at,
          }));

        const validExplicitParent = row.duplicate_of_id
          ? matchingCandidates.find((c) => c.id === row.duplicate_of_id)?.id ?? null
          : null;
        const suggestedDuplicateOfId =
          validExplicitParent ?? matchingCandidates[0]?.id ?? null;

        const reportAudits = (auditsByReportId.get(row.id) ?? []).filter(
          (a) => a.is_demo === row.is_demo,
        );

        return {
          ...safeRow,
          duplicateCandidates: matchingCandidates,
          suggested_duplicate_of_id: suggestedDuplicateOfId,
          audit_actions: reportAudits,
        };
      });

      return NextResponse.json({
        ok: true,
        items,
        effectiveRole: actor.effectiveRole,
        scope: effectiveScope,
      });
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

    if (category !== "all" && VALID_CATEGORIES.has(category)) {
      pubQuery = pubQuery.eq("category", category);
    }

    if (q) {
      const candidateHashes = buildCandidateHashes(q);

      let hmacQuery = supabase
        .from("scam_reports")
        .select("id")
        .eq("status", "published_indication")
        .in("identifier_hash", candidateHashes)
        .limit(20);

      if (scope === "demo") {
        hmacQuery = hmacQuery.eq("is_demo", true);
      } else if (scope === "production") {
        hmacQuery = hmacQuery.eq("is_demo", false);
      }

      const { data: hmacMatches } = await hmacQuery;
      const matchedIds = (hmacMatches ?? []).map((r) => r.id);
      const safePattern = q.replace(/[%_,()]/g, "");
      const orParts: string[] = [];
      if (safePattern) {
        orParts.push(
          `masked_identifier.ilike.%${safePattern}%`,
          `public_summary.ilike.%${safePattern}%`,
        );
      }
      if (matchedIds.length > 0) {
        orParts.unshift(`id.in.(${matchedIds.join(",")})`);
      }
      if (orParts.length > 0) {
        pubQuery = pubQuery.or(orParts.join(","));
      }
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

export async function POST(req: NextRequest) {
  try {
    const actor = await resolveActorContext(req);

    let checkSessionId = "";
    let decision: ReportDecision = "submit_report";
    let userNote: string | null = null;
    let optInScreenshot = false;
    let screenshotFile: File | null = null;

    const contentType = req.headers.get("content-type") || "";
    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      checkSessionId = String(form.get("checkSessionId") || "").trim();
      const rawDecision = String(form.get("decision") || "submit_report").trim();
      decision = rawDecision as ReportDecision;
      const rawNote = String(form.get("userNote") || "").trim();
      userNote = rawNote || null;
      optInScreenshot =
        String(form.get("optInScreenshot") || "false").toLowerCase() === "true";

      const rawFile = form.get("screenshot");
      if (rawFile instanceof File && rawFile.size > 0) {
        screenshotFile = rawFile;
      }
    } else {
      const body = (await req.json()) as {
        checkSessionId?: string;
        decision?: ReportDecision;
        userNote?: string;
        optInScreenshot?: boolean;
      };
      checkSessionId = body.checkSessionId?.trim() || "";
      decision = body.decision ?? "submit_report";
      userNote = body.userNote?.trim() || null;
      optInScreenshot = Boolean(body.optInScreenshot);
    }

    if (
      decision !== "submit_report" &&
      decision !== "mark_safe_false_positive" &&
      decision !== "trigger_emergency_mode"
    ) {
      return NextResponse.json(
        { error: "Jenis keputusan laporan tidak valid." },
        { status: 400 },
      );
    }

    if (!UUID_REGEX.test(checkSessionId)) {
      return NextResponse.json(
        {
          error:
            "Sesi pemeriksaan tidak valid atau masih berupa pratinjau lokal. Jalankan Bedah Bukti terlebih dahulu.",
        },
        { status: 400 },
      );
    }

    // Strict server-side auth gate: guests cannot submit reports into moderation queue
    if (decision === "submit_report" && actor.effectiveRole === "guest") {
      return NextResponse.json(
        {
          error:
            "Pengiriman laporan memerlukan akun terdaftar atau sesi Demo User aktif.",
        },
        { status: 401 },
      );
    }

    if (optInScreenshot && screenshotFile) {
      if (!MIME_TO_EXT[screenshotFile.type]) {
        return NextResponse.json(
          { error: "Format bukti gambar harus JPG, PNG, atau WEBP." },
          { status: 400 },
        );
      }
      if (screenshotFile.size > MAX_SCREENSHOT_BYTES) {
        return NextResponse.json(
          { error: "Ukuran bukti gambar melebihi batas maksimum 3 MB." },
          { status: 400 },
        );
      }
    }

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

    // Ownership validation against authenticated user, guest cookie hash, or demo sandbox
    const ownsByUserId =
      Boolean(actor.authUserId) && session.user_id === actor.authUserId;
    const ownsByGuestHash =
      Boolean(actor.guestSessionHash) &&
      session.guest_session_hash === actor.guestSessionHash;
    const ownsByDemoSandbox =
      (actor.effectiveRole === "demo_user" ||
        actor.effectiveRole === "demo_moderator") &&
      session.is_demo === true;

    if (
      !ownsByUserId &&
      !ownsByGuestHash &&
      !ownsByDemoSandbox &&
      !actor.isRealModerator
    ) {
      return NextResponse.json(
        { error: "Anda tidak memiliki izin untuk memproses sesi pemeriksaan ini." },
        { status: 403 },
      );
    }

    const auditActorRole = toAuditActorRole(actor.effectiveRole);

    if (decision === "mark_safe_false_positive") {
      await supabase
        .from("check_sessions")
        .update({ session_status: "marked_safe" })
        .eq("id", checkSessionId);

      await supabase.from("audit_actions").insert({
        check_session_id: checkSessionId,
        actor_id: actor.authUserId,
        actor_role: auditActorRole,
        decision: "mark_safe_false_positive",
        note: userNote,
        is_demo: Boolean(session.is_demo),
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
        actor_id: actor.authUserId,
        actor_role: auditActorRole,
        decision: "trigger_emergency_mode",
        note: userNote,
        is_demo: Boolean(session.is_demo),
      });

      return NextResponse.json({ ok: true, status: "emergency_triggered" });
    }

    if (session.needs_clarification || session.risk_score === null) {
      return NextResponse.json(
        {
          error:
            "Sesi ini masih membutuhkan klarifikasi sebelum dikirim sebagai laporan.",
        },
        { status: 400 },
      );
    }

    // Check if report already exists for this checkSessionId
    const { data: existingReport } = await supabase
      .from("scam_reports")
      .select(
        "id, official_report_draft, evidence_image_path, webhook_dispatched, is_demo, created_at",
      )
      .eq("check_session_id", checkSessionId)
      .maybeSingle();

    if (existingReport) {
      const { count } = await supabase
        .from("scam_reports")
        .select("id", { head: true, count: "exact" })
        .eq("status", "pending_review")
        .eq("is_demo", existingReport.is_demo);

      return NextResponse.json({
        ok: true,
        reportId: existingReport.id,
        reportCode: `RPT-${existingReport.id.slice(0, 8).toUpperCase()}`,
        draft: existingReport.official_report_draft,
        evidenceImagePath: existingReport.evidence_image_path ?? null,
        webhookDispatched: existingReport.webhook_dispatched,
        webhookTime: new Date(existingReport.created_at).toLocaleTimeString(
          "id-ID",
          {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          },
        ),
        pendingModerationCount: count ?? 0,
      });
    }

    // Never allow a demo actor to create a production (is_demo = false) report
    const isDemo = Boolean(session.is_demo || actor.isDemo);
    const reportId = randomUUID();
    const reportCode = `RPT-${reportId.slice(0, 8).toUpperCase()}`;

    // Verify suggested_duplicate_of_id belongs to the same is_demo scope before persisting
    let validSuggestedDuplicateId: string | null = null;
    if (
      session.suggested_duplicate_of_id &&
      UUID_REGEX.test(session.suggested_duplicate_of_id)
    ) {
      const { data: parentCheck } = await supabase
        .from("scam_reports")
        .select("id")
        .eq("id", session.suggested_duplicate_of_id)
        .eq("is_demo", isDemo)
        .maybeSingle();
      validSuggestedDuplicateId = parentCheck?.id ?? null;
    }

    // Optional private screenshot evidence upload
    let evidenceImagePath: string | null = null;
    if (optInScreenshot && screenshotFile) {
      const ext = MIME_TO_EXT[screenshotFile.type];
      const folder = isDemo ? "demo" : actor.authUserId ?? "guest";
      const storagePath = `${folder}/${reportId}.${ext}`;
      const buffer = Buffer.from(await screenshotFile.arrayBuffer());

      const { error: uploadErr } = await supabase.storage
        .from("evidence-images")
        .upload(storagePath, buffer, {
          contentType: screenshotFile.type,
          upsert: true,
        });

      if (uploadErr) {
        return NextResponse.json(
          {
            error: `Gagal mengunggah bukti gambar privat: ${uploadErr.message}`,
          },
          { status: 500 },
        );
      }

      evidenceImagePath = storagePath;
    }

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
        id: reportId,
        check_session_id: checkSessionId,
        reporter_id: actor.authUserId,
        input_type: session.input_type,
        masked_identifier: session.masked_identifier,
        identifier_hash: session.identifier_hash,
        summary_excerpt: session.summary_excerpt,
        public_summary: redactPublicPii(session.public_summary),
        official_report_draft: draft,
        user_note: userNote,
        evidence_image_path: evidenceImagePath,
        category: session.category === "unknown" ? "other" : session.category,
        risk_score: session.risk_score,
        risk_level:
          session.risk_level === "insufficient_data"
            ? "medium"
            : session.risk_level,
        indicators: session.indicators,
        public_indicators: session.public_indicators,
        agent_reasoning: session.agent_reasoning,
        tool_trace: session.tool_trace,
        suggested_action: session.suggested_action,
        status: "pending_review",
        duplicate_of_id: validSuggestedDuplicateId,
        similar_count: 1,
        webhook_dispatched: false,
        is_demo: isDemo,
      })
      .select("id")
      .single();

    if (insertErr || !insertedReport) {
      if (evidenceImagePath) {
        await supabase.storage
          .from("evidence-images")
          .remove([evidenceImagePath])
          .catch(() => {});
      }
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
      actor_id: actor.authUserId,
      actor_role: auditActorRole,
      decision: "submit_report",
      note: userNote,
      is_demo: isDemo,
    });

    // Optional PII-free webhook dispatch if configured
    let webhookDispatched = false;
    const discordUrl = process.env.DISCORD_WEBHOOK_URL?.trim();
    if (discordUrl) {
      try {
        const res = await fetch(discordUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(3000),
          body: JSON.stringify({
            content: `**[TrustCheck ${reportCode}${isDemo ? " · DEMO" : ""}]** Indikasi \`${session.category}\` (${session.risk_score}/100) — Target: \`${session.masked_identifier}\` menunggu moderasi.`,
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
        actor_id: actor.authUserId,
        actor_role: auditActorRole,
        decision: "webhook_dispatched",
        note: "Discord webhook",
        is_demo: isDemo,
      });
    }

    const { count } = await supabase
      .from("scam_reports")
      .select("id", { head: true, count: "exact" })
      .eq("status", "pending_review")
      .eq("is_demo", isDemo);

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
      evidenceImagePath,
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
