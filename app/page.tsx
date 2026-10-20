import Link from "next/link";
import { ArrowRight, AtSign, Clock, MessageCircle, MapPin, Sparkles, Star } from "lucide-react";
import { ARTISTS, PROMOS, SERVICES, TESTIMONIALS } from "@/lib/data";
import { OPEN_HOURS, STUDIO, rupiah } from "@/lib/format";
import { NailTips } from "@/components/NailTips";

const ARTIST_TINTS: Record<string, string> = {
  "art-larissa": "bg-blush/30",
  "art-nabila": "bg-camel/30",
  "art-chika": "bg-ink/10",
};

function initials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("");
}

export default function HomePage() {
  const featured = SERVICES.slice(0, 4);

  return (
    <div>
      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6 sm:pt-16">
        <div className="grid items-end gap-10 md:grid-cols-2">
          <div>
            <p className="font-mono text-xs text-camel">
              BEAUTY STUDIO · BANDUNG
            </p>
            <h1 className="mt-3 text-balance font-display text-5xl leading-[1.05] text-ink sm:text-6xl">
              Perhiasan paling personal kamu tumbuh sendiri.
            </h1>
            <p className="mt-4 max-w-md text-pretty text-ink/70">
              Pilih stilis, unggah referensi desain, dan amankan slot — semua
              dari ponsel, tanpa antre dan tanpa chat bolak-balik.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/booking"
                className="group inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm text-paper transition-colors duration-150 hover:bg-blush-deep"
              >
                Booking Sekarang
                <ArrowRight
                  size={16}
                  aria-hidden="true"
                  className="transition-transform duration-200 ease-out group-hover:translate-x-0.5"
                />
              </Link>
              <Link
                href="/katalog"
                className="inline-flex items-center rounded-full border border-ink/15 px-5 py-3 text-sm text-ink transition-colors duration-150 hover:bg-cream"
              >
                Lihat Katalog
              </Link>
            </div>
          </div>

          <NailTips className="order-first md:order-last" />
        </div>
      </section>

      {/* Promo aktif */}
      <section aria-label="Promo aktif" className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid gap-3 sm:grid-cols-2">
          {PROMOS.map((promo) => (
            <div
              key={promo.title}
              className="flex items-start gap-3 rounded-2xl bg-cream p-4"
            >
              <Sparkles size={18} className="mt-0.5 shrink-0 text-camel" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold">{promo.title}</p>
                <p className="text-pretty text-sm text-ink/70">{promo.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Layanan utama */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs text-camel">PALING SERING DIPESAN</p>
            <h2 className="mt-1 text-balance font-display text-3xl text-ink">
              Layanan utama
            </h2>
          </div>
          <Link
            href="/katalog"
            className="group hidden items-center gap-1 text-sm text-blush-deep sm:inline-flex"
          >
            Semua layanan
            <ArrowRight size={14} aria-hidden="true" className="transition-transform duration-200 ease-out group-hover:translate-x-0.5" />
          </Link>
        </div>

        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((svc) => (
            <li key={svc.id}>
              <Link
                href={`/booking?layanan=${svc.id}`}
                className="group flex h-full flex-col rounded-2xl border border-ink/10 bg-white p-4 transition-colors duration-150 hover:border-blush"
              >
                <span
                  aria-hidden="true"
                  className="nail-tip relative mb-4 block h-24 w-14"
                  style={{ backgroundColor: svc.swatch }}
                >
                  <span className="absolute bottom-3 left-2 top-3 w-1.5 rounded-full bg-white/40" />
                </span>
                <p className="font-mono text-[11px] text-camel">{svc.category}</p>
                <h3 className="mt-1 text-sm font-semibold">{svc.name}</h3>
                <p className="mt-1 line-clamp-2 text-pretty text-xs text-ink/60">
                  {svc.description}
                </p>
                <p className="mt-3 flex items-center justify-between border-t border-ink/10 pt-3 text-xs text-ink/70">
                  <span className="font-mono tabular-nums">{rupiah(svc.price)}</span>
                  <span className="font-mono">±{svc.duration_minutes} mnt</span>
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Stilis */}
      <section className="bg-cream/60 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="font-mono text-xs text-camel">STILIS STUDIO</p>
          <h2 className="mt-1 text-balance font-display text-3xl text-ink">
            Pilih tangan yang kamu percaya
          </h2>
          <ul className="mt-6 grid gap-4 md:grid-cols-3">
            {ARTISTS.map((artist) => (
              <li
                key={artist.id}
                className="flex flex-col gap-3 rounded-2xl bg-paper p-5"
              >
                <span
                  aria-hidden="true"
                  className={`flex size-12 items-center justify-center rounded-full font-display text-lg ${ARTIST_TINTS[artist.id] ?? "bg-cream"}`}
                >
                  {initials(artist.name)}
                </span>
                <div>
                  <h3 className="text-sm font-semibold">{artist.name}</h3>
                  <p className="text-pretty text-xs text-ink/60">{artist.bio}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Testimoni */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <p className="font-mono text-xs text-camel">KATA PELANGGAN</p>
        <h2 className="mt-1 text-balance font-display text-3xl text-ink">
          Yang kembali booking lagi
        </h2>
        <ul className="mt-6 grid gap-4 md:grid-cols-3">
          {TESTIMONIALS.map((t) => (
            <li key={t.name} className="rounded-2xl border border-ink/10 bg-white p-5">
              <Star size={16} className="text-camel" aria-hidden="true" />
              <blockquote className="mt-3 text-pretty text-sm text-ink/80">
                “{t.quote}”
              </blockquote>
              <p className="mt-3 text-xs text-ink/50">
                {t.name} · {t.meta}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {/* Lokasi & kontak */}
      <section id="lokasi" className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="grid gap-8 rounded-3xl bg-ink p-8 text-paper md:grid-cols-2">
          <div>
            <h2 className="text-balance font-display text-3xl">Mampir ke studio</h2>
            <p className="mt-3 flex items-start gap-2 text-sm text-paper/80">
              <MapPin size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              {STUDIO.address}
            </p>
            <p className="mt-2 flex items-start gap-2 text-sm text-paper/80">
              <Clock size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              {OPEN_HOURS}
            </p>
            <div className="mt-4 flex gap-3">
              <a
                href={STUDIO.instagramUrl}
                aria-label={`Instagram ${STUDIO.instagram}`}
                className="inline-flex size-10 items-center justify-center rounded-full border border-paper/25 transition-colors duration-150 hover:border-blush hover:text-blush"
              >
                <AtSign size={18} aria-hidden="true" />
              </a>
              <a
                href={`https://wa.me/${STUDIO.phoneIntl}`}
                aria-label="WhatsApp studio"
                className="inline-flex size-10 items-center justify-center rounded-full border border-paper/25 transition-colors duration-150 hover:border-blush hover:text-blush"
              >
                <MessageCircle size={18} aria-hidden="true" />
              </a>
            </div>
          </div>
          <div className="flex items-end justify-end">
            <Link
              href="/booking"
              className="group inline-flex items-center gap-2 rounded-full bg-paper px-5 py-3 text-sm text-ink transition-colors duration-150 hover:text-blush-deep"
            >
              Booking slot pertama tersedia
              <ArrowRight size={16} aria-hidden="true" className="transition-transform duration-200 ease-out group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
