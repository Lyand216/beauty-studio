import type { Metadata } from "next";
import { ArtistDashboard } from "@/components/artist/ArtistDashboard";

export const metadata: Metadata = {
  title: "Workspace Stilis",
  description: "Jadwal pesanan terbooking untuk nail artist Beauty Studio.",
  robots: { index: false, follow: false },
};

export default function ArtistPage() {
  return <ArtistDashboard />;
}
