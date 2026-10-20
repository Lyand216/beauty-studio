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
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="font-mono text-xs text-camel">RESERVASI MANDIRI</p>
      <h1 className="mt-1 text-balance font-display text-4xl text-ink">
        Booking slot kamu
      </h1>
      <p className="mt-2 max-w-xl text-pretty text-ink/70">
        Lima langkah singkat. Slot yang tampil hanya yang benar-benar
        tersedia — kalau penuh, jam itu tidak akan bisa dipilih.
      </p>
      <Suspense fallback={null}>
        <BookingWizard />
      </Suspense>
    </div>
  );
}
