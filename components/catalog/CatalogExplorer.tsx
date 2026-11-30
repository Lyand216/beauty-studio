"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";
import { rupiah } from "@/lib/format";
import { SERVICE_CATEGORIES, type Service, type ServiceCategory } from "@/lib/types";
import { useBookings, useServiceOverride } from "@/lib/store";
import { SILK_EASE } from "@/components/MotionPrimitives";

const CATEGORY_SLUGS: Record<ServiceCategory, string> = {
  "3D Art": "3d-art",
  "Gel Polish": "gel-polish",
  "French Manicure": "french",
  "Nail Extension": "extension",
  "Express Manicure": "express",
};

const CATEGORY_FALLBACK_IMAGE: Record<ServiceCategory, string> = {
  "Gel Polish": "/images/cat-gel-polish.jpg",
  "French Manicure": "/images/cat-french.jpg",
  "3D Art": "/images/cat-3d-art.jpg",
  "Nail Extension": "/images/cat-extension.jpg",
  "Express Manicure": "/images/cat-express.jpg",
};

export function CatalogExplorer({ services }: { services: Service[] }) {
  const params = useSearchParams();
  const paramSlug = params.get("kategori");
  const initial =
    SERVICE_CATEGORIES.find((c) => CATEGORY_SLUGS[c] === paramSlug) ?? null;

  const override = useServiceOverride();
  const list = override ?? services;
  const booked = useBookings();
  const [selected, setSelected] = useState<ServiceCategory | null>(initial);
  const filtered = selected ? list.filter((s) => s.category === selected) : list;

  return (
    <div className="mt-8">
      <div
        role="group"
        aria-label="Filter kategori"
        className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-2 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
      >
        <button
          type="button"
          onClick={() => setSelected(null)}
          aria-pressed={selected === null}
          className={cn(
            "relative shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors duration-150",
            selected === null
              ? "border-navy text-surface"
              : "border-line bg-surface text-navy/75 hover:border-navy/30 hover:bg-mist",
          )}
        >
          {selected === null && (
            <motion.span
              layoutId="cat-filter-pill"
              transition={{ type: "spring", stiffness: 420, damping: 34 }}
              className="absolute inset-0 -z-10 rounded-full bg-navy"
            />
          )}
          Semua ({list.length})
        </button>
        {SERVICE_CATEGORIES.map((cat) => {
          const isActive = selected === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelected(isActive ? null : cat)}
              aria-pressed={isActive}
              className={cn(
                "relative shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors duration-150",
                isActive
                  ? "border-cobalt text-surface"
                  : "border-line bg-surface text-navy/75 hover:border-navy/30 hover:bg-mist",
              )}
            >
              {isActive && (
                <motion.span
                  layoutId="cat-filter-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  className="absolute inset-0 -z-10 rounded-full bg-cobalt"
                />
              )}
              {cat}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-line bg-surface p-10 text-center">
          <p className="text-sm text-navy/65">
            Belum ada desain di kategori ini.
          </p>
          <button
            type="button"
            onClick={() => setSelected(null)}
            className="mt-3 text-sm font-medium text-cobalt underline underline-offset-4"
          >
            Lihat semua kategori
          </button>
        </div>
      ) : (
        <motion.ul
          layout
          className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        >
          <AnimatePresence mode="popLayout">
            {filtered.map((svc, idx) => {
              const previouslyBooked = booked.some(
                (b) => b.service_id === svc.id && b.status !== "cancelled",
              );
              const imgSrc =
                svc.image_url ||
                CATEGORY_FALLBACK_IMAGE[svc.category] ||
                "/images/cat-gel-polish.jpg";

              return (
                <motion.li
                  key={svc.id}
                  layout
                  initial={{ opacity: 0, y: 18, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{
                    duration: 0.35,
                    delay: Math.min(idx * 0.04, 0.24),
                    ease: SILK_EASE,
                  }}
                  whileHover={{ y: -4 }}
                  whileTap={{ scale: 0.99 }}
                  className="relative"
                >
                  <Link
                    href={`/booking?layanan=${svc.id}`}
                    className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-colors duration-200 hover:border-cobalt"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-mist sm:aspect-[4/5]">
                      <Image
                        src={imgSrc}
                        alt={`Desain ${svc.name} — ${svc.category}`}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                        className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                      />
                      <span className="absolute left-3 top-3 rounded-full bg-surface/90 px-2.5 py-1 font-mono text-[10px] font-medium text-navy backdrop-blur-xs">
                        {svc.category}
                      </span>
                      {previouslyBooked && (
                        <span className="absolute right-3 top-3 rounded-full bg-plum px-2.5 py-1 font-mono text-[10px] font-medium text-surface">
                          PERNAH DIPESAN
                        </span>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span
                            aria-hidden="true"
                            className="lacquer-dot size-4 shrink-0 rounded-full"
                            style={{ backgroundColor: svc.swatch }}
                          />
                          <h2 className="font-display text-base font-semibold text-navy">
                            {svc.name}
                          </h2>
                        </div>
                        <ArrowUpRight
                          size={16}
                          aria-hidden="true"
                          className="shrink-0 text-navy/35 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-cobalt"
                        />
                      </div>
                      <p className="mt-2 line-clamp-2 text-pretty text-xs leading-relaxed text-navy/65">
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
                </motion.li>
              );
            })}
          </AnimatePresence>
        </motion.ul>
      )}
    </div>
  );
}
