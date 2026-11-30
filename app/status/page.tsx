import type { Metadata } from "next";
import { StatusLookup } from "@/components/status/StatusLookup";

export const metadata: Metadata = {
  title: "Cek Status",
  description:
    "Lacak status reservasi Beauty Studio dengan kode booking atau nomor WhatsApp.",
};

export default function StatusPage() {
  return (
    <div className="w-full px-5 py-12 sm:px-8 lg:px-12 xl:px-16">
      <div className="max-w-2xl">
        <p className="font-mono text-xs uppercase tracking-wider text-cobalt">
          Riwayat Reservasi
        </p>
        <h1 className="mt-1.5 text-balance font-display text-4xl font-semibold tracking-tight text-navy sm:text-5xl">
          Cek status booking
        </h1>
        <p className="mt-2.5 text-pretty text-sm text-navy/70">
          Masukkan kode booking (contoh: <span className="font-mono text-navy">MNK-8F32</span>)
          atau nomor WhatsApp yang dipakai saat reservasi.
        </p>
      </div>
      <div className="max-w-4xl">
        <StatusLookup />
      </div>
    </div>
  );
}
