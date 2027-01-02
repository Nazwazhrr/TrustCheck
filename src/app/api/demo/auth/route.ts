import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

type DemoAuthRole = "demo_user" | "demo_moderator";

const DEMO_CREDENTIAL_ENV: Record<
  DemoAuthRole,
  {
    emailKey: "DEMO_USER_EMAIL" | "DEMO_MODERATOR_EMAIL";
    passwordKey: "DEMO_USER_PASSWORD" | "DEMO_MODERATOR_PASSWORD";
    redirectTo: "/history" | "/moderation";
    label: string;
  }
> = {
  demo_user: {
    emailKey: "DEMO_USER_EMAIL",
    passwordKey: "DEMO_USER_PASSWORD",
    redirectTo: "/history",
    label: "Demo User",
  },
  demo_moderator: {
    emailKey: "DEMO_MODERATOR_EMAIL",
    passwordKey: "DEMO_MODERATOR_PASSWORD",
    redirectTo: "/moderation",
    label: "Demo Moderator",
  },
};

function isUnsetOrPlaceholder(value: string | undefined): value is undefined {
  if (!value) return true;
  const trimmed = value.trim();
  if (!trimmed) return true;
  return trimmed.startsWith("replace-with-") || trimmed.startsWith("YOUR_");
}

function isDemoAuthRole(value: unknown): value is DemoAuthRole {
  return value === "demo_user" || value === "demo_moderator";
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Body request harus berupa JSON yang valid." },
      { status: 400 },
    );
  }

  const role =
    body && typeof body === "object" && "role" in body
      ? (body as { role?: unknown }).role
      : undefined;

  if (!isDemoAuthRole(role)) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Parameter "role" tidak valid. Gunakan "demo_user" atau "demo_moderator".',
      },
      { status: 400 },
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (isUnsetOrPlaceholder(supabaseUrl) || isUnsetOrPlaceholder(supabaseAnonKey)) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Konfigurasi Supabase belum lengkap. Pastikan NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY sudah diisi di .env.local.",
      },
      { status: 503 },
    );
  }

  const config = DEMO_CREDENTIAL_ENV[role];
  const email = process.env[config.emailKey];
  const password = process.env[config.passwordKey];

  const missingKeys: string[] = [];
  if (isUnsetOrPlaceholder(email)) missingKeys.push(config.emailKey);
  if (isUnsetOrPlaceholder(password)) missingKeys.push(config.passwordKey);

  if (missingKeys.length > 0 || !email || !password) {
    return NextResponse.json(
      {
        ok: false,
        error: `Kredensial ${config.label} belum dikonfigurasi. Isi ${missingKeys.join(" dan ")} di .env.local terlebih dahulu.`,
      },
      { status: 503 },
    );
  }

  const trimmedEmail = email.trim();

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: trimmedEmail,
      password,
    });

    if (error || !data.user) {
      return NextResponse.json(
        {
          ok: false,
          error: `Gagal masuk sebagai ${config.label}. Periksa kembali email/password akun demo di Supabase Auth.`,
        },
        { status: 401 },
      );
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("id, full_name, role, is_demo_account")
      .eq("id", data.user.id)
      .maybeSingle();

    const metadataFullName =
      typeof data.user.user_metadata?.full_name === "string"
        ? data.user.user_metadata.full_name
        : null;

    const fallbackFullName =
      data.user.email?.split("@")[0] ?? config.label;

    return NextResponse.json(
      {
        ok: true,
        role,
        redirectTo: config.redirectTo,
        user: {
          id: data.user.id,
          email: data.user.email ?? trimmedEmail,
          fullName: profile?.full_name ?? metadataFullName ?? fallbackFullName,
          profileRole: profile?.role ?? (role === "demo_moderator" ? "demo_moderator" : "user"),
          isDemoAccount: profile?.is_demo_account ?? true,
        },
      },
      { status: 200 },
    );
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: `Terjadi kesalahan saat menghubungi layanan autentikasi untuk ${config.label}.`,
      },
      { status: 500 },
    );
  }
}
