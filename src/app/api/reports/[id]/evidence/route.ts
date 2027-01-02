import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { resolveActorContext } from "@/lib/security/actor";
import { createServiceRoleClient } from "@/lib/supabase/server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const SIGNED_URL_TTL_SECONDS = 120;

export async function GET(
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
            "Akses bukti gambar memerlukan peran Moderator atau Demo Moderator.",
        },
        { status: 403 },
      );
    }

    const supabase = createServiceRoleClient();
    const { data: report, error: fetchErr } = await supabase
      .from("scam_reports")
      .select("id, is_demo, evidence_image_path")
      .eq("id", id)
      .maybeSingle();

    if (fetchErr) {
      return NextResponse.json({ error: fetchErr.message }, { status: 500 });
    }

    if (!report) {
      return NextResponse.json(
        { error: "Laporan tidak ditemukan." },
        { status: 404 },
      );
    }

    if (actor.effectiveRole === "demo_moderator" && !report.is_demo) {
      return NextResponse.json(
        {
          error:
            "Demo Moderator hanya dapat mengakses bukti gambar pada sandbox demo.",
        },
        { status: 403 },
      );
    }

    if (!report.evidence_image_path) {
      return NextResponse.json(
        { error: "Laporan ini tidak memiliki bukti screenshot terlampir." },
        { status: 404 },
      );
    }

    const { data: signed, error: signErr } = await supabase.storage
      .from("evidence-images")
      .createSignedUrl(report.evidence_image_path, SIGNED_URL_TTL_SECONDS);

    if (signErr || !signed?.signedUrl) {
      return NextResponse.json(
        {
          error:
            signErr?.message ||
            "Gagal membuat tautan sementara untuk bukti gambar.",
        },
        { status: 500 },
      );
    }

    return NextResponse.json({
      ok: true,
      signedUrl: signed.signedUrl,
      expiresIn: SIGNED_URL_TTL_SECONDS,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Gagal memuat tautan bukti gambar.",
      },
      { status: 500 },
    );
  }
}
