import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { resolveActorContext } from "@/lib/security/actor";
import { createServiceRoleClient } from "@/lib/supabase/server";

const DEMO_REPORT_SEED_IDS = [
  "11111111-1111-4111-8111-111111111101",
  "11111111-1111-4111-8111-111111111102",
  "11111111-1111-4111-8111-111111111103",
  "11111111-1111-4111-8111-111111111104",
  "11111111-1111-4111-8111-111111111105",
] as const;

const DEMO_CHECK_SESSION_SEEDS = [
  {
    id: "22222222-2222-4222-8222-222222222201",
    parent_check_id: null,
    user_id: null,
    guest_session_hash: null,
    input_type: "phone",
    masked_identifier: "0812-****-0009",
    identifier_hash: "demo_hmac_clarify_phone_01",
    summary_excerpt:
      "Target 0812-****-0009 belum memiliki konteks kronologi yang cukup.",
    public_summary:
      "Pemeriksaan nomor 0812-****-0009 menunggu klarifikasi konteks tambahan sebelum skor risiko ditetapkan.",
    category: "unknown",
    needs_clarification: true,
    clarification_questions: [
      "Nomor ini mengaku sebagai siapa (misalnya kurir paket, CS bank, atau penjual online)?",
      "Apakah pengirim menyertakan tautan, berkas .apk, atau permintaan transfer/OTP?",
    ],
    risk_score: null,
    risk_level: "insufficient_data",
    indicators: [],
    public_indicators: [],
    agent_plan: [
      {
        id: "extract",
        tool: "deterministic_extractor",
        label: "Ekstrak & samarkan identitas target",
        reason: "Menormalisasi nomor dan menghitung hash HMAC-SHA256.",
      },
      {
        id: "clarify",
        tool: "adaptive_clarification_gate",
        label: "Minta konteks tambahan",
        reason: "Input terlalu singkat tanpa tautan atau kronologi.",
      },
    ],
    agent_reasoning:
      "Input hanya berupa nomor telepon tanpa kronologi, tautan, atau tangkapan layar sehingga AI Agent menahan skor (insufficient_data).",
    tool_trace: [
      {
        tool: "deterministic_extractor",
        status: "completed",
        durationMs: 6,
        summary: "Target dinormalisasi menjadi 0812-****-0009.",
      },
      {
        tool: "adaptive_clarification_gate",
        status: "waiting_human",
        durationMs: 2,
        summary: "Menunggu klarifikasi konteks singkat dari pengguna.",
      },
    ],
    suggested_action: {
      verificationScript:
        "Mohon kirim informasi tambahan mengenai konteks chat atau transaksi sebelum transfer.",
      recommendedBankChannel: "BCA",
    },
    analysis_mode: "demo_cached",
    suggested_duplicate_of_id: null,
    session_status: "needs_clarification",
    is_demo: true,
  },
  {
    id: "22222222-2222-4222-8222-222222222202",
    parent_check_id: null,
    user_id: null,
    guest_session_hash: null,
    input_type: "url",
    masked_identifier: "promo-undian-contoh[.]invalid/[redacted-path]",
    identifier_hash: "demo_hmac_checked_phishing_02",
    summary_excerpt:
      "Tautan sintetis mengaku program undian poin bank yang meminta login dan verifikasi OTP.",
    public_summary:
      "Terindikasi tautan phishing berkedok klaim poin/hadiah bank pada domain tidak resmi dengan permintaan kode OTP.",
    category: "phishing_link",
    needs_clarification: false,
    clarification_questions: [],
    risk_score: 86,
    risk_level: "high",
    indicators: [
      "Domain tiruan tidak resmi",
      "Permintaan kode OTP / login",
      "Tekanan batas waktu klaim hari ini",
    ],
    public_indicators: [
      "Domain tiruan non-resmi",
      "Permintaan kode OTP di luar aplikasi resmi",
    ],
    agent_plan: [
      {
        id: "extract",
        tool: "deterministic_extractor",
        label: "Ekstrak & samarkan identitas target",
        reason: "Menormalisasi tautan dan menghitung hash HMAC-SHA256.",
      },
      {
        id: "probe",
        tool: "probe_url_live",
        label: "Bedah domain & ekstensi tautan",
        reason: "Memeriksa TLD berisiko dan kemiripan merek bank.",
      },
      {
        id: "ai",
        tool: "agent_forensic_synthesis",
        label: "Sintesis forensik AI Agent & Risk Floor",
        reason: "Menilai sinyal rekayasa sosial dan menerapkan Risk Floor.",
      },
    ],
    agent_reasoning:
      "Kombinasi domain tiruan .invalid dengan permintaan kode OTP memicu Objective Risk Floor >= 75.",
    tool_trace: [
      {
        tool: "deterministic_extractor",
        status: "completed",
        durationMs: 8,
        summary:
          "1 tautan di-defang (promo-undian-contoh[.]invalid/[redacted-path]).",
      },
      {
        tool: "probe_url_live",
        status: "completed",
        durationMs: 24,
        summary: "Domain non-resmi menyerupai layanan bank terdeteksi.",
      },
      {
        tool: "agent_forensic_synthesis",
        status: "completed",
        durationMs: 41,
        summary: "AI Agent TrustCheck menilai skor 86/100 (phishing_link).",
      },
    ],
    suggested_action: {
      verificationScript:
        "Saya hanya mengecek promo poin melalui aplikasi resmi bank, bukan lewat tautan chat.",
      recommendedBankChannel: "BRI",
    },
    analysis_mode: "demo_cached",
    suggested_duplicate_of_id: null,
    session_status: "checked",
    is_demo: true,
  },
  {
    id: "22222222-2222-4222-8222-222222222203",
    parent_check_id: null,
    user_id: null,
    guest_session_hash: null,
    input_type: "bank_account",
    masked_identifier: "BCA ****-0001",
    identifier_hash: "demo_hmac_olshop_dp_03",
    summary_excerpt:
      "Penjual direct-chat sintetis menawarkan perangkat jauh di bawah pasar dan mendesak DP 50% tanpa rekber.",
    public_summary:
      "Terindikasi pola penipuan jual-beli direct-chat: penawaran harga tidak wajar, penolakan escrow/rekber, serta desakan DP segera.",
    category: "marketplace_fraud",
    needs_clarification: false,
    clarification_questions: [],
    risk_score: 78,
    risk_level: "high",
    indicators: [
      "Harga jauh di bawah pasar",
      "Menolak rekber / COD",
      "Desakan DP 50%",
    ],
    public_indicators: [
      "Penawaran harga tidak wajar",
      "Penolakan transaksi via rekening bersama",
      "Tekanan DP cepat",
    ],
    agent_plan: [
      {
        id: "extract",
        tool: "deterministic_extractor",
        label: "Ekstrak & samarkan identitas target",
        reason: "Menormalisasi rekening menjadi BCA ****-0001.",
      },
      {
        id: "ai",
        tool: "agent_forensic_synthesis",
        label: "Sintesis forensik AI Agent & Risk Floor",
        reason: "Menilai sinyal desakan DP tanpa rekber.",
      },
    ],
    agent_reasoning:
      "Rute adaptif melewati probe URL karena tidak ada tautan; sinyal perilaku non-rekber menghasilkan risiko tinggi.",
    tool_trace: [
      {
        tool: "deterministic_extractor",
        status: "completed",
        durationMs: 8,
        summary: "Nomor rekening dinormalisasi menjadi BCA ****-0001.",
      },
      {
        tool: "agent_forensic_synthesis",
        status: "completed",
        durationMs: 35,
        summary: "AI Agent TrustCheck menilai skor 78/100 (marketplace_fraud).",
      },
    ],
    suggested_action: {
      verificationScript:
        "Saya hanya bersedia transaksi lewat marketplace resmi atau video call live.",
      recommendedBankChannel: "BCA",
    },
    analysis_mode: "demo_cached",
    suggested_duplicate_of_id: null,
    session_status: "submitted_report",
    is_demo: true,
  },
  {
    id: "22222222-2222-4222-8222-222222222204",
    parent_check_id: null,
    user_id: null,
    guest_session_hash: null,
    input_type: "message",
    masked_identifier: "notifikasi-resmi-contoh[.]invalid",
    identifier_hash: "demo_hmac_marked_safe_04",
    summary_excerpt:
      "Pesan pengingat tagihan rutin sintetis tanpa tautan unduhan .apk dan tanpa permintaan OTP atau transfer pribadi.",
    public_summary:
      "Pesan pengingat rutin tanpa tautan berbahaya atau permintaan data rahasia; ditandai aman oleh pengguna.",
    category: "other",
    needs_clarification: false,
    clarification_questions: [],
    risk_score: 18,
    risk_level: "low",
    indicators: [],
    public_indicators: [],
    agent_plan: [
      {
        id: "extract",
        tool: "deterministic_extractor",
        label: "Ekstrak & samarkan identitas target",
        reason:
          "Menormalisasi isi pesan dan memeriksa keberadaan tautan atau permintaan sensitif.",
      },
      {
        id: "ai",
        tool: "agent_forensic_synthesis",
        label: "Sintesis forensik AI Agent & Risk Floor",
        reason: "Memverifikasi tidak ada sinyal rekayasa sosial kritis.",
      },
    ],
    agent_reasoning:
      "Tidak ditemukan berkas .apk, permintaan OTP/PIN, atau desakan transfer pribadi; risiko dinilai rendah.",
    tool_trace: [
      {
        tool: "deterministic_extractor",
        status: "completed",
        durationMs: 5,
        summary: "Tidak ditemukan pola berbahaya kritis pada pesan.",
      },
      {
        tool: "agent_forensic_synthesis",
        status: "completed",
        durationMs: 28,
        summary: "AI Agent TrustCheck menilai skor 18/100 (other).",
      },
    ],
    suggested_action: {
      verificationScript:
        "Tetap cek tagihan melalui aplikasi resmi untuk memastikan nominal sesuai.",
      recommendedBankChannel: "Mandiri",
    },
    analysis_mode: "demo_cached",
    suggested_duplicate_of_id: null,
    session_status: "marked_safe",
    is_demo: true,
  },
];

const DEMO_CHECK_SESSION_SEED_IDS = DEMO_CHECK_SESSION_SEEDS.map((s) => s.id);

export async function POST(req: NextRequest) {
  try {
    const actor = await resolveActorContext(req);
    if (!actor.isModerator) {
      return NextResponse.json(
        {
          error:
            "Reset sandbox demo hanya untuk Moderator atau Demo Moderator.",
        },
        { status: 403 },
      );
    }

    const supabase = createServiceRoleClient();

    // 1. Clear demo audit_actions
    await supabase.from("audit_actions").delete().eq("is_demo", true);

    // 2. Delete non-seed demo reports created during testing
    await supabase
      .from("scam_reports")
      .delete()
      .eq("is_demo", true)
      .not("id", "in", `(${DEMO_REPORT_SEED_IDS.join(",")})`);

    // 3. Delete non-seed demo check_sessions and restore the 4 canonical demo seed check_sessions
    await supabase
      .from("check_sessions")
      .delete()
      .eq("is_demo", true)
      .not("id", "in", `(${DEMO_CHECK_SESSION_SEED_IDS.join(",")})`);

    const { error: seedSessionsErr } = await supabase
      .from("check_sessions")
      .upsert(DEMO_CHECK_SESSION_SEEDS, { onConflict: "id" });

    if (seedSessionsErr) {
      return NextResponse.json(
        { error: `Gagal mereset sesi pemeriksaan demo: ${seedSessionsErr.message}` },
        { status: 500 },
      );
    }

    // 4. Restore the 5 canonical synthetic demo scam_reports (2 published, 3 pending_review)
    await Promise.all([
      supabase
        .from("scam_reports")
        .update({
          status: "published_indication",
          similar_count: 3,
          duplicate_of_id: null,
          check_session_id: null,
        })
        .eq("id", "11111111-1111-4111-8111-111111111101"),
      supabase
        .from("scam_reports")
        .update({
          status: "published_indication",
          similar_count: 2,
          duplicate_of_id: null,
          check_session_id: null,
        })
        .eq("id", "11111111-1111-4111-8111-111111111102"),
      supabase
        .from("scam_reports")
        .update({
          status: "pending_review",
          similar_count: 1,
          duplicate_of_id: null,
          check_session_id: "22222222-2222-4222-8222-222222222203",
        })
        .eq("id", "11111111-1111-4111-8111-111111111103"),
      supabase
        .from("scam_reports")
        .update({
          status: "pending_review",
          similar_count: 1,
          duplicate_of_id: null,
          check_session_id: null,
        })
        .in("id", [
          "11111111-1111-4111-8111-111111111104",
          "11111111-1111-4111-8111-111111111105",
        ]),
    ]);

    const { count } = await supabase
      .from("scam_reports")
      .select("id", { head: true, count: "exact" })
      .eq("status", "pending_review")
      .eq("is_demo", true);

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
