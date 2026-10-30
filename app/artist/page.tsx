import type { Metadata } from "next";
import { ArtistDashboard } from "@/components/artist/ArtistDashboard";

export const metadata: Metadata = {
  title: "Jadwal Stilis",
  description: "Jadwal pesanan untuk nail artist yang sedang masuk.",
  robots: { index: false, follow: false },
};

export default function ArtistPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="font-mono text-xs text-camel">RUANG STILIS</p>
      <h1 className="mt-1 text-balance font-display text-4xl text-ink">
        Jadwal saya
      </h1>
      <p className="mt-2 max-w-xl text-pretty text-ink/70">
        Pesanan yang diarahkan ke kamu — lengkap dengan catatan klien dan
        detail layanan.
      </p>
      <ArtistDashboard />
    </div>
  );
}
