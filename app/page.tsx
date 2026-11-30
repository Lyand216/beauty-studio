import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  AtSign,
  Clock,
  MapPin,
  MessageCircle,
} from "lucide-react";
import { ARTISTS, PROMOS, SERVICES, TESTIMONIALS } from "@/lib/data";
import { OPEN_HOURS, STUDIO, rupiah } from "@/lib/format";
import {
  HeroItem,
  HeroPhotoReveal,
  HeroPlateReveal,
  HeroSequence,
  HoverLift,
  ScrollReveal,
  StudioMarquee,
  TestimonialCarousel,
} from "@/components/MotionPrimitives";

const ARTIST_SPECIALTY: Record<string, string> = {
  "art-larissa": "3D Sculpting & Charm",
  "art-nabila": "Gel Polish & French",
  "art-chika": "Express & Cuticle Care",
};

export default function HomePage() {
  const featured = SERVICES.slice(0, 4);

  return (
    <div className="w-full">
      {/* Full-Bleed Split-Viewport Hero with Orchestrated Entrance */}
      <section className="grid min-h-[calc(100dvh-4rem)] w-full border-b border-line lg:grid-cols-2">
        <HeroSequence className="flex flex-col justify-between px-5 py-12 sm:px-8 lg:px-12 lg:py-16 xl:px-16">
          <HeroItem>
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-navy/55">
              Jl. Riau No. 21, Bandung — Selasa s.d. Minggu
            </p>
          </HeroItem>

          <div className="my-12 lg:my-0">
            <HeroItem>
              <h1 className="max-w-xl text-balance font-display text-5xl font-semibold leading-[1.02] tracking-tight text-navy sm:text-6xl xl:text-[4.25rem]">
                Perhiasan paling personal kamu{" "}
                <span className="text-cobalt">tumbuh sendiri.</span>
              </h1>
            </HeroItem>

            <HeroItem>
              <p className="mt-6 max-w-md text-pretty text-base leading-relaxed text-navy/70">
                Pilih desain dan stilis, unggah foto referensi, lalu kunci slot
                jam kosong secara langsung — tanpa antre dan tanpa chat
                bolak-balik.
              </p>
            </HeroItem>

            <HeroItem>
              <div className="mt-9 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/booking"
                  className="group inline-flex items-center gap-2 rounded-full bg-cobalt px-7 py-3.5 text-sm font-semibold text-surface transition-all duration-150 hover:bg-cobalt-deep active:scale-[0.98]"
                >
                  Booking Sekarang
                  <ArrowRight
                    size={16}
                    aria-hidden="true"
                    className="transition-transform duration-200 group-hover:translate-x-1"
                  />
                </Link>
                <Link
                  href="/katalog"
                  className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-7 py-3.5 text-sm font-semibold text-navy transition-all duration-150 hover:border-navy hover:bg-mist active:scale-[0.98]"
                >
                  Lihat Katalog
                </Link>
              </div>
            </HeroItem>
          </div>

          <HeroItem>
            <div className="flex flex-wrap items-center gap-4 border-t border-line pt-5 text-xs text-navy/60">
              <span>Gel Polish · French · 3D Art · Extension · Express</span>
            </div>
          </HeroItem>
        </HeroSequence>

        {/* Right edge-to-edge editorial photograph */}
        <div className="relative min-h-[56vh] w-full overflow-hidden bg-mist lg:min-h-full">
          <HeroPhotoReveal className="relative h-full min-h-[56vh] w-full lg:min-h-full">
            <Image
              src="/images/hero-nails.jpg"
              alt="Hasil gel polish Aurora Glaze dengan kilau mutiara di Beauty Studio Bandung"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </HeroPhotoReveal>

          {/* Signature lacquer quick-book plate */}
          <HeroPlateReveal className="absolute bottom-6 left-6 right-6 sm:left-auto sm:w-80">
            <Link
              href="/booking?layanan=svc-aurora-glaze"
              className="group flex items-center gap-4 rounded-2xl border border-surface/60 bg-surface/92 p-4 shadow-lg backdrop-blur-md transition-colors hover:border-cobalt"
            >
              <span
                aria-hidden="true"
                className="lacquer-dot size-10 shrink-0 rounded-full border border-surface"
                style={{ backgroundColor: "#D9B8C4" }}
              />
              <div className="min-w-0 flex-1">
                <p className="font-mono text-[10px] uppercase tracking-wider text-cobalt">
                  Dipakai di foto
                </p>
                <p className="truncate font-display text-sm font-semibold text-navy">
                  Aurora Glaze — Gel Polish
                </p>
                <p className="font-mono text-xs text-navy/60">
                  {rupiah(185000)} · ±75 mnt
                </p>
              </div>
              <ArrowUpRight
                size={16}
                aria-hidden="true"
                className="shrink-0 text-navy/45 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-cobalt"
              />
            </Link>
          </HeroPlateReveal>
        </div>
      </section>

      {/* Smooth Compositor-Only Atelier Marquee */}
      <StudioMarquee />

      {/* Full-Width Promo Band */}
      <section aria-label="Promo aktif" className="w-full border-b border-line bg-surface">
        <div className="grid w-full divide-y divide-line md:grid-cols-2 md:divide-x md:divide-y-0">
          {PROMOS.map((promo, i) => (
            <ScrollReveal
              key={promo.title}
              delay={i * 0.08}
              y={14}
              className="flex items-baseline justify-between gap-6 px-5 py-6 sm:px-8 lg:px-12 xl:px-16"
            >
              <div>
                <p
                  className={
                    i === 0
                      ? "font-mono text-[11px] uppercase tracking-wider text-cobalt"
                      : "font-mono text-[11px] uppercase tracking-wider text-plum"
                  }
                >
                  Penawaran Studio
                </p>
                <p className="mt-1 font-display text-lg font-semibold text-navy">
                  {promo.title}
                </p>
                <p className="mt-0.5 text-pretty text-sm text-navy/65">
                  {promo.detail}
                </p>
              </div>
              <Link
                href="/booking"
                className="shrink-0 font-mono text-xs font-medium text-navy underline underline-offset-4 transition-colors hover:text-cobalt"
              >
                Pakai
              </Link>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* Full-Width Layanan Utama — Staggered Editorial Gallery */}
      <section className="w-full px-5 py-20 sm:px-8 lg:px-12 xl:px-16">
        <ScrollReveal className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-wider text-cobalt">
              Paling Sering Dipesan
            </p>
            <h2 className="mt-1.5 text-balance font-display text-3xl font-semibold tracking-tight text-navy sm:text-4xl">
              Layanan utama studio
            </h2>
          </div>
          <Link
            href="/katalog"
            className="group inline-flex items-center gap-1.5 text-sm font-semibold text-navy underline decoration-line decoration-2 underline-offset-8 transition-colors hover:text-cobalt hover:decoration-cobalt"
          >
            Lihat semua 10 desain
            <ArrowRight
              size={15}
              aria-hidden="true"
              className="transition-transform duration-200 group-hover:translate-x-1"
            />
          </Link>
        </ScrollReveal>

        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((svc, idx) => (
            <li key={svc.id}>
              <ScrollReveal delay={idx * 0.07} className="h-full">
                <HoverLift className="h-full">
                  <Link
                    href={`/booking?layanan=${svc.id}`}
                    className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-colors duration-200 hover:border-cobalt"
                  >
                    <div className="relative aspect-[4/5] w-full overflow-hidden bg-mist">
                      <Image
                        src={svc.image_url ?? "/images/cat-gel-polish.jpg"}
                        alt={`Contoh desain ${svc.name} — ${svc.category}`}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                        className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                      />
                      <span className="absolute left-3.5 top-3.5 rounded-full bg-surface/92 px-3 py-1 font-mono text-[10px] font-medium text-navy backdrop-blur-xs">
                        {svc.category}
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className="lacquer-dot size-3.5 shrink-0 rounded-full"
                          style={{ backgroundColor: svc.swatch }}
                        />
                        <h3 className="font-display text-lg font-semibold text-navy">
                          {svc.name}
                        </h3>
                      </div>
                      <p className="mt-2 line-clamp-2 text-pretty text-sm leading-relaxed text-navy/65">
                        {svc.description}
                      </p>
                      <div className="mt-auto flex items-center justify-between border-t border-line/70 pt-4 text-xs">
                        <span className="font-mono font-semibold tabular-nums text-navy">
                          {rupiah(svc.price)}
                        </span>
                        <span className="font-mono text-navy/55">
                          ±{svc.duration_minutes} mnt
                        </span>
                      </div>
                    </div>
                  </Link>
                </HoverLift>
              </ScrollReveal>
            </li>
          ))}
        </ul>
      </section>

      {/* Full-Width Stilis & Ruang Studio */}
      <section className="w-full border-y border-line bg-surface px-5 py-20 sm:px-8 lg:px-12 xl:px-16">
        <div className="grid items-end gap-8 lg:grid-cols-[1fr_1.15fr]">
          <ScrollReveal>
            <p className="font-mono text-xs uppercase tracking-wider text-plum">
              Stilis Studio
            </p>
            <h2 className="mt-1.5 text-balance font-display text-3xl font-semibold tracking-tight text-navy sm:text-4xl">
              Pilih tangan yang kamu percaya
            </h2>
            <p className="mt-3 max-w-lg text-pretty text-sm leading-relaxed text-navy/65">
              Setiap stilis punya spesialisasi teknik tersendiri. Pilih stilis
              favoritmu, atau gunakan opsi{" "}
              <span className="font-medium text-navy">Any Available Artist</span>{" "}
              saat butuh jam paling dekat.
            </p>
          </ScrollReveal>
          <ScrollReveal delay={0.1}>
            <div className="relative aspect-[21/9] w-full overflow-hidden rounded-2xl border border-line bg-mist">
              <Image
                src="/images/studio-interior.jpg"
                alt="Interior ruang kerja bersih dan terang di Beauty Studio Bandung"
                fill
                sizes="(max-width: 1024px) 100vw, 55vw"
                className="object-cover transition-transform duration-700 ease-out hover:scale-[1.03]"
              />
            </div>
          </ScrollReveal>
        </div>

        <ul className="mt-12 grid gap-6 md:grid-cols-3">
          {ARTISTS.map((artist, idx) => (
            <li key={artist.id}>
              <ScrollReveal delay={idx * 0.08} className="h-full">
                <HoverLift className="h-full">
                  <div className="group h-full overflow-hidden rounded-2xl border border-line bg-porcelain transition-colors duration-200 hover:border-cobalt/60">
                    <div className="relative aspect-[4/4] w-full overflow-hidden bg-mist">
                      <Image
                        src={artist.avatar_url || "/images/artist-larissa.jpg"}
                        alt={`Potret stilis ${artist.name}`}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="p-6">
                      <p className="font-mono text-[11px] uppercase tracking-wider text-cobalt">
                        {ARTIST_SPECIALTY[artist.id] ?? "Nail Stylist"}
                      </p>
                      <h3 className="mt-1 font-display text-xl font-semibold text-navy">
                        {artist.name}
                      </h3>
                      <p className="mt-2 text-pretty text-sm leading-relaxed text-navy/70">
                        {artist.bio}
                      </p>
                    </div>
                  </div>
                </HoverLift>
              </ScrollReveal>
            </li>
          ))}
        </ul>
      </section>

      {/* Full-Width Testimoni — Sliding Carousel */}
      <section className="w-full px-5 py-20 sm:px-8 lg:px-12 xl:px-16">
        <ScrollReveal>
          <p className="font-mono text-xs uppercase tracking-wider text-cobalt">
            Kata Pelanggan
          </p>
          <h2 className="mt-1.5 text-balance font-display text-3xl font-semibold tracking-tight text-navy sm:text-4xl">
            Yang kembali booking lagi
          </h2>
        </ScrollReveal>

        <TestimonialCarousel items={TESTIMONIALS} />
      </section>

      {/* Full-Bleed Studio Location & Closing CTA */}
      <section id="lokasi" className="w-full border-t border-line bg-navy text-surface">
        <div className="grid w-full items-stretch lg:grid-cols-2">
          <ScrollReveal className="flex flex-col justify-between px-5 py-14 sm:px-8 lg:px-12 lg:py-20 xl:px-16">
            <div>
              <p className="font-mono text-xs uppercase tracking-wider text-surface/55">
                Kunjungi Studio
              </p>
              <h2 className="mt-2 text-balance font-display text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">
                Mampir ke ruang kerja kami di Jl. Riau
              </h2>
              <div className="mt-6 space-y-3 text-sm text-surface/80">
                <p className="flex items-start gap-2.5">
                  <MapPin size={16} className="mt-0.5 shrink-0 text-cobalt" aria-hidden="true" />
                  {STUDIO.address}
                </p>
                <p className="flex items-start gap-2.5">
                  <Clock size={16} className="mt-0.5 shrink-0 text-cobalt" aria-hidden="true" />
                  {OPEN_HOURS}
                </p>
              </div>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-3.5">
              <Link
                href="/booking"
                className="group inline-flex items-center gap-2 rounded-full bg-cobalt px-7 py-3.5 text-sm font-semibold text-surface transition-all duration-150 hover:bg-cobalt-deep active:scale-[0.98]"
              >
                Booking slot pertama tersedia
                <ArrowRight
                  size={16}
                  aria-hidden="true"
                  className="transition-transform duration-200 group-hover:translate-x-1"
                />
              </Link>
              <a
                href={STUDIO.instagramUrl}
                aria-label={`Instagram ${STUDIO.instagram}`}
                className="inline-flex size-12 items-center justify-center rounded-full border border-surface/20 text-surface/85 transition-all duration-150 hover:scale-105 hover:border-surface hover:text-surface"
              >
                <AtSign size={18} aria-hidden="true" />
              </a>
              <a
                href={`https://wa.me/${STUDIO.phoneIntl}`}
                aria-label="WhatsApp studio"
                className="inline-flex size-12 items-center justify-center rounded-full border border-surface/20 text-surface/85 transition-all duration-150 hover:scale-105 hover:border-surface hover:text-surface"
              >
                <MessageCircle size={18} aria-hidden="true" />
              </a>
            </div>
          </ScrollReveal>

          <div className="relative min-h-72 w-full overflow-hidden">
            <Image
              src="/images/cat-3d-art.jpg"
              alt="Detail sculpted pearl nail art di Beauty Studio"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover transition-transform duration-700 ease-out hover:scale-[1.03]"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
