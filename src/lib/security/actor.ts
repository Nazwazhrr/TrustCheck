import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { hashIdentifier } from "@/lib/security/hmac";
import {
  createClient as createSupabaseServerClient,
  createServiceRoleClient,
} from "@/lib/supabase/server";

export type EffectiveRole =
  | "guest"
  | "user"
  | "moderator"
  | "demo_user"
  | "demo_moderator";

export interface ActorContext {
  authUserId: string | null;
  authEmail: string | null;
  fullName: string | null;
  profileRole: "user" | "moderator" | null;
  isDemoAccount: boolean;
  demoRole: "guest" | "demo_user" | "demo_moderator";
  effectiveRole: EffectiveRole;
  isDemo: boolean;
  isModerator: boolean;
  isRealModerator: boolean;
  guestToken: string | null;
  guestSessionHash: string | null;
}

const DEMO_COOKIE_NAME = "tc_demo_role";
const GUEST_COOKIE_NAME = "tc_guest_session";
const HEX_64_REGEX = /^[0-9a-f]{64}$/i;

function getDemoSigningSecret(): string {
  return (
    process.env.GUEST_SESSION_SECRET ||
    process.env.HMAC_SECRET ||
    "trustcheck-local-demo-secret"
  );
}

function parseCookieHeader(
  header: string | null | undefined,
): Record<string, string> {
  const result: Record<string, string> = {};
  if (!header) return result;

  for (const part of header.split(";")) {
    const eqIndex = part.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    const rawValue = part.slice(eqIndex + 1).trim();
    if (!key) continue;
    try {
      result[key] = decodeURIComponent(rawValue);
    } catch {
      result[key] = rawValue;
    }
  }

  return result;
}

export function signDemoRoleToken(
  role: "demo_user" | "demo_moderator",
): string {
  const signatureHex = createHmac("sha256", getDemoSigningSecret())
    .update(role)
    .digest("hex");
  return `${role}.${signatureHex}`;
}

export function verifyDemoRoleToken(
  token: string | undefined | null,
): "demo_user" | "demo_moderator" | null {
  if (!token || typeof token !== "string") {
    return null;
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return null;
  }

  const [role, signatureHex] = parts;
  if (role !== "demo_user" && role !== "demo_moderator") {
    return null;
  }

  if (!HEX_64_REGEX.test(signatureHex)) {
    return null;
  }

  const expectedHex = createHmac("sha256", getDemoSigningSecret())
    .update(role)
    .digest("hex");

  const expectedBuf = Buffer.from(expectedHex, "hex");
  const actualBuf = Buffer.from(signatureHex, "hex");

  if (expectedBuf.length !== actualBuf.length) {
    return null;
  }

  return timingSafeEqual(expectedBuf, actualBuf) ? role : null;
}

function isHttpsRequest(request: Request): boolean {
  const forwardedProto = request.headers.get("x-forwarded-proto");
  if (forwardedProto) {
    const firstProto = forwardedProto.split(",")[0]?.trim().toLowerCase();
    if (firstProto === "https") return true;
    if (firstProto === "http") return false;
  }
  return request.url.toLowerCase().startsWith("https://");
}

export function buildCookieHeader(
  name: string,
  value: string,
  maxAgeSeconds: number,
  httpOnly = true,
  requestOrSecure?: Request | boolean,
): string {
  const safeMaxAge = Math.max(0, Math.floor(maxAgeSeconds));
  const segments = [
    `${name}=${encodeURIComponent(value)}`,
    "Path=/",
    "SameSite=Lax",
    `Max-Age=${safeMaxAge}`,
  ];

  if (httpOnly !== false) {
    segments.push("HttpOnly");
  }

  const shouldSetSecure =
    typeof requestOrSecure === "boolean"
      ? requestOrSecure
      : requestOrSecure
        ? isHttpsRequest(requestOrSecure)
        : false;

  if (shouldSetSecure) {
    segments.push("Secure");
  }

  return segments.join("; ");
}

export async function resolveActorContext(
  request?: Request,
): Promise<ActorContext> {
  const headerCookies = parseCookieHeader(request?.headers.get("cookie"));

  let cookieStore: Awaited<ReturnType<typeof cookies>> | null = null;
  try {
    cookieStore = await cookies();
  } catch {
    // May be called outside Next.js dynamic request context
  }

  const rawDemoCookie =
    headerCookies[DEMO_COOKIE_NAME] ??
    cookieStore?.get(DEMO_COOKIE_NAME)?.value ??
    null;

  const rawGuestCookie =
    headerCookies[GUEST_COOKIE_NAME] ??
    cookieStore?.get(GUEST_COOKIE_NAME)?.value ??
    null;

  const guestToken =
    rawGuestCookie && rawGuestCookie.trim().length > 0
      ? rawGuestCookie.trim()
      : null;

  let guestSessionHash: string | null = null;
  if (guestToken) {
    try {
      guestSessionHash = hashIdentifier(guestToken);
    } catch {
      guestSessionHash = createHmac("sha256", getDemoSigningSecret())
        .update(guestToken.toLowerCase())
        .digest("hex");
    }
  }

  let authUserId: string | null = null;
  let authEmail: string | null = null;
  let fullName: string | null = null;
  let profileRole: "user" | "moderator" | null = null;
  let isDemoAccount = false;

  try {
    const authClient = await createSupabaseServerClient();
    const { data } = await authClient.auth.getUser();

    if (data?.user) {
      authUserId = data.user.id;
      authEmail = data.user.email ?? null;
      if (typeof data.user.user_metadata?.full_name === "string") {
        fullName = data.user.user_metadata.full_name;
      }

      try {
        const serviceClient = createServiceRoleClient();
        const { data: profile } = await serviceClient
          .from("profiles")
          .select("role, full_name, is_demo_account")
          .eq("id", data.user.id)
          .maybeSingle();

        if (profile) {
          if (
            typeof profile.full_name === "string" &&
            profile.full_name.trim().length > 0
          ) {
            fullName = profile.full_name;
          }

          if (
            profile.role === "moderator" ||
            profile.role === "demo_moderator"
          ) {
            profileRole = "moderator";
          } else {
            profileRole = "user";
          }

          isDemoAccount =
            Boolean(profile.is_demo_account) ||
            profile.role === "demo_moderator";
        } else {
          profileRole = "user";
          isDemoAccount = false;
        }
      } catch {
        profileRole = "user";
        isDemoAccount = false;
      }
    }
  } catch {
    // Unauthenticated or Supabase server client unavailable
  }

  let effectiveRole: EffectiveRole = "guest";
  let demoRole: "guest" | "demo_user" | "demo_moderator" = "guest";
  let isDemo = false;

  if (authUserId) {
    if (isDemoAccount) {
      effectiveRole =
        profileRole === "moderator" ? "demo_moderator" : "demo_user";
      demoRole = effectiveRole;
      isDemo = true;
    } else {
      effectiveRole = profileRole === "moderator" ? "moderator" : "user";
      demoRole = "guest";
      isDemo = false;
    }
  } else {
    const verifiedDemoRole = verifyDemoRoleToken(rawDemoCookie);
    if (verifiedDemoRole) {
      effectiveRole = verifiedDemoRole;
      demoRole = verifiedDemoRole;
      isDemo = true;
    } else {
      effectiveRole = "guest";
      demoRole = "guest";
      isDemo = false;
    }
  }

  const isModerator =
    effectiveRole === "moderator" || effectiveRole === "demo_moderator";
  const isRealModerator = effectiveRole === "moderator";

  return {
    authUserId,
    authEmail,
    fullName,
    profileRole,
    isDemoAccount,
    demoRole,
    effectiveRole,
    isDemo,
    isModerator,
    isRealModerator,
    guestToken,
    guestSessionHash,
  };
}
