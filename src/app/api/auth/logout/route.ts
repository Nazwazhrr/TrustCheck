import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { buildCookieHeader } from "@/lib/security/actor";
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  } catch {
    // Non-blocking signOut fallback
  }

  const res = NextResponse.json(
    { ok: true },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
  res.headers.append(
    "Set-Cookie",
    buildCookieHeader("tc_demo_role", "", 0, true, req),
  );
  return res;
}
