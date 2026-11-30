import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingWizard } from "@/components/booking/Wizard";

export const metadata: Metadata = {
  title: "Booking",
  description:
    "Reservasi slot perawatan kuku di Beauty Studio: pilih layanan, stilis, jadwal, unggah referensi desain, dan bayar DP dalam satu alur.",
};

export default function BookingPage() {
  return (
    <div className="w-full px-5 py-12 sm:px-8 lg:px-12 xl:px-16">
      <div className="max-w-2xl">
        <p className="font-mono text-xs uppercase tracking-wider text-cobalt">
          Reservasi Mandiri
        </p>
        <h1 className="mt-1.5 text-balance font-display text-4xl font-semibold tracking-tight text-navy sm:text-5xl">
          Booking slot kamu
        </h1>
        <p className="mt-2.5 text-pretty text-sm leading-relaxed text-navy/70">
          Lima langkah singkat. Hanya jam yang benar-benar tersedia yang dapat
          dipilih — anti bentrok antar pelanggan.
        </p>
      </div>
      <Suspense fallback={null}>
        <BookingWizard />
      </Suspense>
    </div>
  );
}
