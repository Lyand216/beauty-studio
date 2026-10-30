import Link from "next/link";
import { AtSign, MessageCircle, MapPin } from "lucide-react";
import { STUDIO } from "@/lib/format";

const YEAR = new Date().getFullYear();

export function Footer() {
  return (
    <footer className="mt-auto bg-ink text-paper">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <p className="font-display text-2xl">
              BEAUTY STUDIO
              <span aria-hidden="true" className="ml-1 inline-block size-2 rounded-full bg-blush align-middle" />
            </p>
            <p className="mt-2 max-w-xs text-pretty text-sm text-paper/70">
              Nail art & booking studio di Bandung. Kuku kecil, diperhatikan
              besar.
            </p>
          </div>

          <div className="text-sm">
            <p className="font-mono text-xs text-blush">ALAMAT & JAM</p>
            <p className="mt-2 flex items-start gap-2 text-paper/80">
              <MapPin size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              {STUDIO.address}
            </p>
            <p className="mt-2 text-paper/80">Selasa–Minggu 10.00–20.00, Senin tutup</p>
          </div>

          <div className="text-sm">
            <p className="font-mono text-xs text-blush">HUBUNGI</p>
            <div className="mt-2 flex flex-col gap-2">
              <a
                href={`https://wa.me/${STUDIO.phoneIntl}`}
                className="inline-flex items-center gap-2 text-paper/80 hover:text-blush"
              >
                <MessageCircle size={16} aria-hidden="true" />
                {STUDIO.phone}
              </a>
              <a
                href={STUDIO.instagramUrl}
                className="inline-flex items-center gap-2 text-paper/80 hover:text-blush"
              >
                <AtSign size={16} aria-hidden="true" />
                {STUDIO.instagram}
              </a>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-paper/15 pt-4 text-xs text-paper/50">
          <p>© {YEAR} {STUDIO.name}</p>
          <Link href="/artist/login" className="text-paper/50 hover:text-blush">
            Login Stilis
          </Link>
          <span aria-hidden="true">·</span>
          <Link href="/admin" className="text-paper/50 hover:text-blush">
            Akses Admin (demo)
          </Link>
        </div>
      </div>
    </footer>
  );
}
