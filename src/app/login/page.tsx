import type { Metadata } from "next";
import { LoginView } from "@/components/LoginView";

export const metadata: Metadata = {
  title: "Masuk & Daftar Akun — TrustCheck",
  description:
    "Masuk ke akun TrustCheck, daftar akun baru, atau gunakan akses 1-klik Demo User dan Demo Moderator untuk mencoba alur pelaporan dan moderasi terisolasi.",
};

export default function LoginPage() {
  return <LoginView />;
}
