import type { Metadata } from "next";
import { HistoryView } from "@/components/HistoryView";

export const metadata: Metadata = {
  title: "Riwayat Pemeriksaan — TrustCheck",
  description:
    "Lihat kembali riwayat pemeriksaan pribadi, lanjutkan klarifikasi AI, dan salin draf laporan resmi TrustCheck.",
};

export default function HistoryPage() {
  return <HistoryView />;
}
