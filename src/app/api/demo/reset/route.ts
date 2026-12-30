import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";

const DEMO_SEED_IDS = [
  "11111111-1111-4111-8111-111111111101",
  "11111111-1111-4111-8111-111111111102",
  "11111111-1111-4111-8111-111111111103",
  "11111111-1111-4111-8111-111111111104",
  "11111111-1111-4111-8111-111111111105",
];

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      demoRole?: string;
    };
    if (body.demoRole && body.demoRole !== "demo_moderator") {
      return NextResponse.json(
        { error: "Reset sandbox demo hanya untuk Demo Moderator." },
        { status: 403 },
      );
    }

    const supabase = createServiceRoleClient();

    // Delete non-seed demo reports created during testing
    await supabase
      .from("scam_reports")
      .delete()
      .eq("is_demo", true)
      .not("id", "in", `(${DEMO_SEED_IDS.join(",")})`);

    // Restore the 5 canonical synthetic demo states (2 published, 3 pending_review)
    await Promise.all([
      supabase
        .from("scam_reports")
        .update({ status: "published_indication", similar_count: 3, duplicate_of_id: null })
        .eq("id", "11111111-1111-4111-8111-111111111101"),
      supabase
        .from("scam_reports")
        .update({ status: "published_indication", similar_count: 2, duplicate_of_id: null })
        .eq("id", "11111111-1111-4111-8111-111111111102"),
      supabase
        .from("scam_reports")
        .update({ status: "pending_review", similar_count: 1, duplicate_of_id: null })
        .in("id", [
          "11111111-1111-4111-8111-111111111103",
          "11111111-1111-4111-8111-111111111104",
          "11111111-1111-4111-8111-111111111105",
        ]),
    ]);

    const { count } = await supabase
      .from("scam_reports")
      .select("id", { head: true, count: "exact" })
      .eq("status", "pending_review");

    return NextResponse.json({
      ok: true,
      pendingModerationCount: count ?? 3,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal reset data demo." },
      { status: 500 },
    );
  }
}
