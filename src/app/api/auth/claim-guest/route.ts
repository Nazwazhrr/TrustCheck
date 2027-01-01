import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { resolveActorContext } from "@/lib/security/actor";
import { createServiceRoleClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  const actor = await resolveActorContext(req);

  if (!actor.authUserId) {
    return NextResponse.json(
      {
        ok: false,
        error: "Anda harus login terlebih dahulu untuk mengklaim sesi tamu.",
      },
      { status: 401 },
    );
  }

  if (!actor.guestSessionHash) {
    return NextResponse.json({ ok: true, claimedCount: 0 });
  }

  try {
    const supabase = createServiceRoleClient();
    const { data, error } = await supabase
      .from("check_sessions")
      .update({ user_id: actor.authUserId })
      .eq("guest_session_hash", actor.guestSessionHash)
      .is("user_id", null)
      .select("id");

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 500 },
      );
    }

    return NextResponse.json({
      ok: true,
      claimedCount: data?.length ?? 0,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Gagal mengklaim riwayat sesi tamu.",
      },
      { status: 500 },
    );
  }
}
