import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const VALID_ROLES = new Set(["guest", "demo_user", "demo_moderator"]);

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { role?: string };
  const role = body.role && VALID_ROLES.has(body.role) ? body.role : "guest";

  const res = NextResponse.json({ ok: true, role });
  res.cookies.set("tc_demo_role", role, {
    path: "/",
    httpOnly: false,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
