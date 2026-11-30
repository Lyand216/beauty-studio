import type { Metadata } from "next";
import { ArtistLoginForm } from "@/components/artist/ArtistLogin";

export const metadata: Metadata = {
  title: "Login Stilis",
  description: "Masuk untuk melihat jadwal pesanan yang dipesan ke kamu.",
  robots: { index: false, follow: false },
};

export default function ArtistLoginPage() {
  return (
    <div className="mx-auto flex max-w-6xl justify-center px-4 pb-20 pt-8 sm:px-6">
      <ArtistLoginForm />
    </div>
  );
}
