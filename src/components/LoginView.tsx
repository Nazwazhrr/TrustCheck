"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState, useSyncExternalStore, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { DemoRole } from "@/lib/trustcheck-types";
import {
  TrustCheckLogoMark,
  TrustCheckNavbar,
} from "@/components/TrustCheckNavbar";
import { TrustCheckFooter } from "@/components/TrustCheckFooter";

type AuthTab = "signin" | "signup";

interface FeedbackMessage {
  type: "error" | "success";
  text: string;
}

interface DemoAuthResponse {
  ok: boolean;
  role?: "demo_user" | "demo_moderator";
  redirectTo?: string;
  error?: string;
}

function mapSupabaseAuthError(message: string, tab: AuthTab): string {
  const lower = message.toLowerCase();

  if (lower.includes("invalid login credentials")) {
    return "Email atau kata sandi tidak sesuai. Periksa kembali lalu coba lagi.";
  }
  if (lower.includes("email not confirmed")) {
    return "Email belum dikonfirmasi. Silakan cek kotak masuk email Anda terlebih dahulu.";
  }
  if (lower.includes("user already registered") || lower.includes("already been registered")) {
    return "Email ini sudah terdaftar. Silakan pindah ke tab Masuk.";
  }
  if (lower.includes("password should be at least")) {
    return "Kata sandi minimal 6 karakter.";
  }
  if (lower.includes("missing next_public_supabase")) {
    return "Konfigurasi Supabase belum lengkap di file .env.local.";
  }
  if (tab === "signup") {
    return message || "Pendaftaran akun gagal. Silakan coba beberapa saat lagi.";
  }
  return message || "Gagal masuk ke akun. Silakan coba beberapa saat lagi.";
}

function subscribeDemoRole(onStoreChange: () => void) {
  const handleStorage = (event: StorageEvent) => {
    if (event.key === "trustcheck_demo_role") {
      onStoreChange();
    }
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener("trustcheck-demo-role-change", onStoreChange);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener("trustcheck-demo-role-change", onStoreChange);
  };
}

function getDemoRoleSnapshot(): DemoRole {
  try {
    const saved = window.localStorage.getItem("trustcheck_demo_role");
    if (saved === "demo_user" || saved === "demo_moderator" || saved === "guest") {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return "guest";
}

function getServerDemoRoleSnapshot(): DemoRole {
  return "guest";
}

export function LoginView() {
  const router = useRouter();

  const demoRole = useSyncExternalStore(
    subscribeDemoRole,
    getDemoRoleSnapshot,
    getServerDemoRoleSnapshot,
  );
  const [activeTab, setActiveTab] = useState<AuthTab>("signin");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [demoLoadingRole, setDemoLoadingRole] = useState<
    "demo_user" | "demo_moderator" | null
  >(null);
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);

  const isBusy = submitting || demoLoadingRole !== null;

  function switchTab(nextTab: AuthTab) {
    setActiveTab(nextTab);
    setFeedback(null);
  }

  const persistDemoRole = useCallback((role: DemoRole) => {
    try {
      if (role === "guest") {
        window.localStorage.removeItem("trustcheck_demo_role");
      } else {
        window.localStorage.setItem("trustcheck_demo_role", role);
      }
      window.dispatchEvent(new Event("trustcheck-demo-role-change"));
    } catch {
      // Ignore storage access errors
    }
  }, []);

  async function handleDemoAuth(role: "demo_user" | "demo_moderator") {
    setFeedback(null);
    setDemoLoadingRole(role);

    try {
      const response = await fetch("/api/demo/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });

      const payload = (await response.json()) as DemoAuthResponse;

      if (!response.ok || !payload.ok) {
        setFeedback({
          type: "error",
          text:
            payload.error ??
            "Gagal masuk menggunakan akun demo. Periksa konfigurasi .env.local.",
        });
        return;
      }

      const resolvedRole = payload.role ?? role;
      const redirectTo =
        payload.redirectTo ??
        (resolvedRole === "demo_moderator" ? "/moderation" : "/history");

      persistDemoRole(resolvedRole);
      router.push(redirectTo);
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Tidak dapat terhubung ke server autentikasi demo. Pastikan server berjalan normal.",
      });
    } finally {
      setDemoLoadingRole(null);
    }
  }

  async function handleNavbarRoleSelect(role: DemoRole) {
    if (role === "guest") {
      try {
        await fetch("/api/demo/auth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role: "guest" }),
        });
      } catch {
        // Fallback to local signOut below
      }
      try {
        const supabase = createClient();
        await supabase.auth.signOut();
      } catch {
        // Still clear local role state even if client env is missing
      }
      persistDemoRole("guest");
      router.refresh();
      return;
    }

    await handleDemoAuth(role);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);

    const trimmedEmail = email.trim();
    const trimmedName = fullName.trim();

    if (!trimmedEmail || !password) {
      setFeedback({
        type: "error",
        text: "Email dan kata sandi wajib diisi.",
      });
      return;
    }

    if (activeTab === "signup" && !trimmedName) {
      setFeedback({
        type: "error",
        text: "Nama lengkap wajib diisi untuk membuat akun baru.",
      });
      return;
    }

    if (activeTab === "signup" && password.length < 6) {
      setFeedback({
        type: "error",
        text: "Kata sandi minimal 6 karakter.",
      });
      return;
    }

    setSubmitting(true);

    try {
      const supabase = createClient();

      if (activeTab === "signin") {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });

        if (error || !data.user) {
          setFeedback({
            type: "error",
            text: mapSupabaseAuthError(error?.message ?? "", "signin"),
          });
          return;
        }

        const { data: profile } = await supabase
          .from("profiles")
          .select("role, is_demo_account")
          .eq("id", data.user.id)
          .maybeSingle();

        const isMod =
          profile?.role === "moderator" || profile?.role === "demo_moderator";

        if (profile?.role === "demo_moderator") {
          persistDemoRole("demo_moderator");
        } else if (profile?.is_demo_account) {
          persistDemoRole("demo_user");
        } else {
          persistDemoRole("guest");
        }

        router.push(isMod ? "/moderation" : "/history");
        router.refresh();
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            full_name: trimmedName,
          },
        },
      });

      if (error) {
        setFeedback({
          type: "error",
          text: mapSupabaseAuthError(error.message, "signup"),
        });
        return;
      }

      if (data.session) {
        persistDemoRole("guest");
        router.push("/history");
        router.refresh();
        return;
      }

      setFeedback({
        type: "success",
        text: "Akun berhasil dibuat. Silakan periksa kotak masuk email Anda untuk konfirmasi sebelum masuk.",
      });
      setPassword("");
      setActiveTab("signin");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Terjadi kesalahan saat memproses permintaan.";
      setFeedback({
        type: "error",
        text: mapSupabaseAuthError(message, activeTab),
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f8fafc] text-[#1e293b]">
      <TrustCheckNavbar
        demoRole={demoRole}
        onSelectRole={handleNavbarRoleSelect}
      />

      <main className="flex flex-1 items-center justify-center bg-[#e8eef5] px-5 py-12 sm:px-10 sm:py-16">
        <section
          aria-labelledby="login-heading"
          className="w-full max-w-[460px] rounded-[28px] border border-[#1e293b]/10 bg-white p-6 shadow-[0_22px_50px_-20px_rgba(30,41,59,0.16)] sm:p-8"
        >
          {/* Card Header */}
          <div className="text-center">
            <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#e8eef5]">
              <TrustCheckLogoMark className="h-7 w-7" />
            </div>
            <h1
              id="login-heading"
              className="mt-4 font-heading text-[26px] font-extrabold leading-[1.12] tracking-[-0.03em] text-[#1e293b] sm:text-[28px]"
            >
              {activeTab === "signin"
                ? "Masuk ke TrustCheck"
                : "Daftar Akun Baru"}
            </h1>
            <p className="mt-2 text-[14px] leading-[1.55] text-[#64748b]">
              {activeTab === "signin"
                ? "Akses riwayat pemeriksaan, ajukan laporan ke moderator, dan salin draf laporan resmi."
                : "Buat akun gratis untuk menyimpan riwayat pemeriksaan dan ikut melaporkan modus penipuan."}
            </p>
          </div>

          {/* Segmented Pill Tabs */}
          <div
            role="tablist"
            aria-label="Pilih mode autentikasi"
            className="mt-6 grid grid-cols-2 gap-1 rounded-full bg-[#e8eef5] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "signin"}
              onClick={() => switchTab("signin")}
              className={`focus-ink min-h-[44px] cursor-pointer rounded-full px-4 text-[13.5px] font-semibold transition-all ${
                activeTab === "signin"
                  ? "bg-white text-[#1e293b] shadow-sm"
                  : "text-[#64748b] hover:text-[#1e293b]"
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "signup"}
              onClick={() => switchTab("signup")}
              className={`focus-ink min-h-[44px] cursor-pointer rounded-full px-4 text-[13.5px] font-semibold transition-all ${
                activeTab === "signup"
                  ? "bg-white text-[#1e293b] shadow-sm"
                  : "text-[#64748b] hover:text-[#1e293b]"
              }`}
            >
              Daftar Akun
            </button>
          </div>

          {/* Feedback Alert */}
          {feedback && (
            <div
              role="alert"
              className={`mt-5 flex items-start gap-2.5 rounded-[16px] border px-4 py-3 text-[13.5px] leading-[1.5] ${
                feedback.type === "error"
                  ? "border-[#d92d20]/25 bg-[#d92d20]/5 text-[#d92d20]"
                  : "border-[#3b66d4]/25 bg-[#e8eef5] text-[#1e293b]"
              }`}
            >
              {feedback.type === "error" ? (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#d92d20]" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#3b66d4]" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {/* Auth Form */}
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {activeTab === "signup" && (
              <div>
                <label
                  htmlFor="login-fullname"
                  className="mb-1.5 block text-[13px] font-semibold text-[#1e293b]"
                >
                  Nama Lengkap
                </label>
                <input
                  id="login-fullname"
                  name="full_name"
                  type="text"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Contoh: Budi Santoso"
                  disabled={isBusy}
                  className="focus-ink min-h-[46px] w-full rounded-[16px] border border-[#1e293b]/10 bg-[#f8fafc] px-4 text-[14.5px] text-[#1e293b] placeholder:text-[#64748b]/70 transition-colors focus:border-[#3b66d4] focus:bg-white disabled:opacity-60"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-[13px] font-semibold text-[#1e293b]"
              >
                Email
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@contoh.id"
                disabled={isBusy}
                className="focus-ink min-h-[46px] w-full rounded-[16px] border border-[#1e293b]/10 bg-[#f8fafc] px-4 text-[14.5px] text-[#1e293b] placeholder:text-[#64748b]/70 transition-colors focus:border-[#3b66d4] focus:bg-white disabled:opacity-60"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-[13px] font-semibold text-[#1e293b]"
              >
                Kata Sandi
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={
                    activeTab === "signin" ? "current-password" : "new-password"
                  }
                  required
                  minLength={activeTab === "signup" ? 6 : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    activeTab === "signup"
                      ? "Minimal 6 karakter"
                      : "Masukkan kata sandi"
                  }
                  disabled={isBusy}
                  className="focus-ink min-h-[46px] w-full rounded-[16px] border border-[#1e293b]/10 bg-[#f8fafc] pl-4 pr-12 text-[14.5px] text-[#1e293b] placeholder:text-[#64748b]/70 transition-colors focus:border-[#3b66d4] focus:bg-white disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? "Sembunyikan kata sandi"
                      : "Tampilkan kata sandi"
                  }
                  className="focus-ink absolute right-1 top-1/2 inline-flex h-[40px] w-[40px] -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[#64748b] transition-colors hover:bg-[#e8eef5] hover:text-[#1e293b]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isBusy}
              className="focus-ink mt-2 inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[#1e293b] px-6 text-[14.5px] font-semibold text-white shadow-sm transition-all hover:bg-[#334155] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>
                    {activeTab === "signin" ? "Memproses masuk..." : "Mendaftarkan akun..."}
                  </span>
                </>
              ) : (
                <>
                  <span>{activeTab === "signin" ? "Masuk" : "Daftar Akun"}</span>
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/16">
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </>
              )}
            </button>
          </form>

          {/* 1-Click Sandbox Demo Box */}
          <div className="mt-6 rounded-[20px] border border-[#1e293b]/10 bg-[#f8fafc] p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#64748b]">
                Akses 1-Klik Sandbox Demo
              </p>
              <span className="rounded-full bg-[#e8eef5] px-2.5 py-0.5 font-mono text-[10px] font-medium text-[#1e293b]">
                is_demo = true
              </span>
            </div>
            <p className="mt-1.5 text-[12.5px] leading-[1.5] text-[#64748b]">
              Masuk instan tanpa mengisi formulir untuk mencoba alur pelaporan dan moderasi terisolasi.
            </p>

            <div className="mt-3.5 flex flex-col gap-2.5">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleDemoAuth("demo_user")}
                className="focus-ink inline-flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-full border border-[#1e293b]/10 bg-white px-4 text-[13.5px] font-semibold text-[#1e293b] shadow-sm transition-all hover:bg-[#e8eef5] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-65"
              >
                <span className="inline-flex items-center gap-2.5">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#e8eef5] text-[#1e293b]">
                    <UserCheck className="h-3.5 w-3.5" />
                  </span>
                  <span>Masuk Demo User</span>
                </span>
                {demoLoadingRole === "demo_user" ? (
                  <Loader2 className="h-4 w-4 animate-spin text-[#1e293b]" />
                ) : (
                  <ArrowRight className="h-4 w-4 text-[#64748b]" />
                )}
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleDemoAuth("demo_moderator")}
                className="focus-ink inline-flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-full bg-[#3b66d4] px-4 text-[13.5px] font-semibold text-white shadow-sm transition-all hover:bg-[#2d54b8] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-65"
              >
                <span className="inline-flex items-center gap-2.5">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-white">
                    <ShieldCheck className="h-3.5 w-3.5" />
                  </span>
                  <span>Masuk Demo Moderator</span>
                </span>
                {demoLoadingRole === "demo_moderator" ? (
                  <Loader2 className="h-4 w-4 animate-spin text-white" />
                ) : (
                  <ArrowRight className="h-4 w-4 text-white/85" />
                )}
              </button>
            </div>
          </div>

          {/* Back to home without login */}
          <div className="mt-5 text-center">
            <Link
              href="/"
              className="focus-ink inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-4 text-[13.5px] font-semibold text-[#64748b] transition-colors hover:bg-[#e8eef5] hover:text-[#1e293b]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Lanjut periksa tanpa login</span>
            </Link>
          </div>
        </section>
      </main>

      <TrustCheckFooter />
    </div>
  );
}
