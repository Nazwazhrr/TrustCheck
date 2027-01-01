import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  buildCookieHeader,
  resolveActorContext,
  signDemoRoleToken,
} from "@/lib/security/actor";
import {
  createClient as createSupabaseServerClient,
  createServiceRoleClient,
} from "@/lib/supabase/server";

type DemoRoleInput = "guest" | "demo_user" | "demo_moderator";

const VALID_ROLES = new Set<DemoRoleInput>([
  "guest",
  "demo_user",
  "demo_moderator",
]);

export async function GET(req: NextRequest) {
  const actor = await resolveActorContext(req);

  return NextResponse.json(
    {
      ok: true,
      role: actor.demoRole,
      demoRole: actor.demoRole,
      effectiveRole: actor.effectiveRole,
      isDemo: actor.isDemo,
      isModerator: actor.isModerator,
      isRealModerator: actor.isRealModerator,
      hasGuestSession: Boolean(actor.guestToken),
      authUser: actor.authUserId
        ? {
            id: actor.authUserId,
            email: actor.authEmail,
            fullName: actor.fullName,
            role: actor.profileRole ?? "user",
            isDemoAccount: actor.isDemoAccount,
          }
        : null,
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { role?: string };
  const role: DemoRoleInput =
    body.role && VALID_ROLES.has(body.role as DemoRoleInput)
      ? (body.role as DemoRoleInput)
      : "guest";

  if (role === "guest") {
    try {
      const supabase = await createSupabaseServerClient();
      await supabase.auth.signOut();
    } catch {
      // Non-blocking signOut
    }

    const res = NextResponse.json(
      {
        ok: true,
        role: "guest",
        demoRole: "guest",
        effectiveRole: "guest",
        isDemo: false,
        isModerator: false,
        isRealModerator: false,
        authUser: null,
      },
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

  const email =
    role === "demo_moderator"
      ? process.env.DEMO_MODERATOR_EMAIL
      : process.env.DEMO_USER_EMAIL;
  const password =
    role === "demo_moderator"
      ? process.env.DEMO_MODERATOR_PASSWORD
      : process.env.DEMO_USER_PASSWORD;

  let authUser: {
    id: string;
    email: string | null;
    fullName: string | null;
    role: "user" | "moderator";
    isDemoAccount: boolean;
  } | null = null;

  try {
    const supabase = await createSupabaseServerClient();
    if (email && password) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (!error && data.user) {
        let fullName =
          typeof data.user.user_metadata?.full_name === "string"
            ? data.user.user_metadata.full_name
            : null;
        let profileRole: "user" | "moderator" =
          role === "demo_moderator" ? "moderator" : "user";
        let isDemoAccount = true;

        try {
          const service = createServiceRoleClient();
          const { data: profile } = await service
            .from("profiles")
            .select("role, full_name, is_demo_account")
            .eq("id", data.user.id)
            .maybeSingle();

          if (profile) {
            if (typeof profile.full_name === "string" && profile.full_name.trim()) {
              fullName = profile.full_name;
            }
            profileRole =
              profile.role === "moderator" || profile.role === "demo_moderator"
                ? "moderator"
                : "user";
            isDemoAccount =
              Boolean(profile.is_demo_account) ||
              profile.role === "demo_moderator";
          }
        } catch {
          // Use fallback metadata when profile query is unavailable
        }

        authUser = {
          id: data.user.id,
          email: data.user.email ?? null,
          fullName,
          role: profileRole,
          isDemoAccount,
        };
      } else {
        // Clear any existing auth session so the signed demo cookie takes effect cleanly
        await supabase.auth.signOut().catch(() => {});
      }
    } else {
      await supabase.auth.signOut().catch(() => {});
    }
  } catch {
    // Non-blocking fallback to signed HttpOnly cookie
  }

  const signedToken = signDemoRoleToken(role);
  const res = NextResponse.json(
    {
      ok: true,
      role,
      demoRole: role,
      effectiveRole: role,
      isDemo: true,
      isModerator: role === "demo_moderator",
      isRealModerator: false,
      authUser,
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
  res.headers.append(
    "Set-Cookie",
    buildCookieHeader("tc_demo_role", signedToken, 86400, true, req),
  );
  return res;
}
