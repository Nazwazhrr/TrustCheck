import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  let supabaseStatus: "connected" | "not_configured" | "error" = "not_configured";

  if (supabaseUrl && supabaseAnonKey) {
    try {
      const supabase = createClient(supabaseUrl, supabaseAnonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { error } = await supabase
        .from("scam_patterns")
        .select("id", { head: true, count: "exact" })
        .limit(1);

      supabaseStatus = error ? "error" : "connected";
    } catch {
      supabaseStatus = "error";
    }
  }

  return NextResponse.json(
    {
      ok: true,
      service: "trustcheck",
      supabase: supabaseStatus,
      timestamp: new Date().toISOString(),
    },
    { status: 200 },
  );
}
