import type { Metadata } from "next";
import { ArtistLoginForm } from "@/components/artist/ArtistLogin";

export const metadata: Metadata = {
  title: "Login Stilis",
  description: "Masuk untuk melihat jadwal pesanan yang dipesan ke kamu.",
  robots: { index: false, follow: false },
};

export default function ArtistLoginPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-porcelain px-4 py-10">
      <ArtistLoginForm />
    </div>
  );
}
