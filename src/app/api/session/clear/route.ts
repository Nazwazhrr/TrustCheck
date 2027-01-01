import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { buildCookieHeader } from "@/lib/security/actor";

export async function POST(req: NextRequest) {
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
    buildCookieHeader("tc_guest_session", "", 0, true, req),
  );
  return res;
}
