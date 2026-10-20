import type { Metadata } from "next";
import { Suspense } from "react";
import { SERVICES } from "@/lib/data";
import { CatalogExplorer } from "@/components/catalog/CatalogExplorer";

export const metadata: Metadata = {
  title: "Katalog",
  description:
    "Katalog portofolio nail art Beauty Studio: gel polish, french manicure, 3D art, nail extension, dan express manicure — lengkap dengan estimasi durasi dan harga.",
};

export default function CatalogPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="font-mono text-xs text-camel">PORTOFOLIO</p>
      <h1 className="mt-1 text-balance font-display text-4xl text-ink">
        Katalog desain
      </h1>
      <p className="mt-2 max-w-xl text-pretty text-ink/70">
        Setiap gaya punya estimasi durasi dan harga. Pilih satu untuk
        langsung masuk ke alur booking.
      </p>
      <Suspense fallback={null}>
        <CatalogExplorer services={SERVICES} />
      </Suspense>
    </div>
  );
}
