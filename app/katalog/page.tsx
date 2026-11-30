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
    <div className="w-full px-5 py-12 sm:px-8 lg:px-12 xl:px-16">
      <div className="max-w-2xl">
        <p className="font-mono text-xs uppercase tracking-wider text-cobalt">
          Portofolio Atelier
        </p>
        <h1 className="mt-1.5 text-balance font-display text-4xl font-semibold tracking-tight text-navy sm:text-5xl">
          Katalog desain & layanan
        </h1>
        <p className="mt-2.5 text-pretty text-sm leading-relaxed text-navy/70">
          Setiap gaya dilengkapi foto hasil, estimasi durasi akurat, dan harga
          transparan. Pilih desain untuk langsung masuk ke alur reservasi.
        </p>
      </div>
      <Suspense fallback={null}>
        <CatalogExplorer services={SERVICES} />
      </Suspense>
    </div>
  );
}
