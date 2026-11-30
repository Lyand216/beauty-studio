import type { Metadata } from "next";
import { ArtistDashboard } from "@/components/artist/ArtistDashboard";

export const metadata: Metadata = {
  title: "Jadwal Stilis",
  description: "Jadwal pesanan untuk nail artist yang sedang masuk.",
  robots: { index: false, follow: false },
};

export default function ArtistPage() {
  return (
    <div className="w-full px-5 py-12 sm:px-8 lg:px-12 xl:px-16">
      <p className="font-mono text-xs uppercase tracking-wider text-cobalt">
        Ruang Stilis
      </p>
      <h1 className="mt-1.5 text-balance font-display text-4xl font-semibold tracking-tight text-navy sm:text-5xl">
        Jadwal saya
      </h1>
      <p className="mt-2 max-w-xl text-pretty text-sm text-navy/70">
        Pesanan yang diarahkan ke kamu — lengkap dengan catatan klien dan detail
        layanan.
      </p>
      <ArtistDashboard />
    </div>
  );
}
