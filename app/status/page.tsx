import type { Metadata } from "next";
import { StatusLookup } from "@/components/status/StatusLookup";

export const metadata: Metadata = {
  title: "Cek Status",
  description:
    "Lacak status reservasi Beauty Studio dengan kode booking atau nomor WhatsApp.",
};

export default function StatusPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <p className="font-mono text-xs text-camel">RIWAYAT RESERVASI</p>
      <h1 className="mt-1 text-balance font-display text-4xl text-ink">
        Cek status booking
      </h1>
      <p className="mt-2 text-pretty text-ink/70">
        Masukkan kode booking (contoh: MNK-8F32) atau nomor WhatsApp yang
        dipakai saat booking.
      </p>
      <StatusLookup />
    </div>
  );
}
