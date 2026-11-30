import Link from "next/link";
import { AtSign, Clock, MapPin, MessageCircle } from "lucide-react";
import { STUDIO } from "@/lib/format";
import { BrandLogo } from "@/components/BrandLogo";

const YEAR = new Date().getFullYear();

export function Footer() {
  return (
    <footer className="mt-auto w-full border-t border-line bg-navy text-surface">
      <div className="w-full px-5 py-12 sm:px-8 lg:px-12 xl:px-16">
        <div className="grid gap-10 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2.5">
              <BrandLogo inverted />
              <p className="font-display text-xl font-bold tracking-tight">
                BEAUTY STUDIO
              </p>
            </div>
            <p className="mt-3 max-w-sm text-pretty text-sm leading-relaxed text-surface/70">
              Nail art atelier & reservasi mandiri di Bandung. Presisi kecil yang
              tampil penuh di setiap gerak tangan.
            </p>
          </div>

          <div className="text-sm">
            <p className="font-mono text-[11px] uppercase tracking-wider text-surface/50">
              Studio & Jam Buka
            </p>
            <p className="mt-3 flex items-start gap-2.5 text-surface/85">
              <MapPin size={16} className="mt-0.5 shrink-0 text-cobalt" aria-hidden="true" />
              {STUDIO.address}
            </p>
            <p className="mt-2 flex items-start gap-2.5 text-surface/75">
              <Clock size={16} className="mt-0.5 shrink-0 text-cobalt" aria-hidden="true" />
              Selasa–Minggu 10.00–20.00, Senin tutup
            </p>
          </div>

          <div className="text-sm">
            <p className="font-mono text-[11px] uppercase tracking-wider text-surface/50">
              Kontak Langsung
            </p>
            <div className="mt-3 flex flex-col gap-2.5">
              <a
                href={`https://wa.me/${STUDIO.phoneIntl}`}
                className="inline-flex items-center gap-2.5 text-surface/85 transition-colors hover:text-surface"
              >
                <MessageCircle size={16} className="text-cobalt" aria-hidden="true" />
                {STUDIO.phone}
              </a>
              <a
                href={STUDIO.instagramUrl}
                className="inline-flex items-center gap-2.5 text-surface/85 transition-colors hover:text-surface"
              >
                <AtSign size={16} className="text-cobalt" aria-hidden="true" />
                {STUDIO.instagram}
              </a>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-surface/10 pt-5 text-xs text-surface/55">
          <p>© {YEAR} {STUDIO.name} · Bandung</p>
          <div className="flex items-center gap-4">
            <Link href="/artist/login" className="transition-colors hover:text-surface">
              Portal Stilis
            </Link>
            <span aria-hidden="true" className="text-surface/25">
              /
            </span>
            <Link href="/admin" className="transition-colors hover:text-surface">
              Dashboard Admin
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
