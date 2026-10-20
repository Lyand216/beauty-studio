"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { rupiah } from "@/lib/format";
import { SERVICE_CATEGORIES, type Service, type ServiceCategory } from "@/lib/types";
import { useBookings, useServiceOverride } from "@/lib/store";

const CATEGORY_SLUGS: Record<ServiceCategory, string> = {
  "3D Art": "3d-art",
  "Gel Polish": "gel-polish",
  "French Manicure": "french",
  "Nail Extension": "extension",
  "Express Manicure": "express",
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
    <div className="mt-6">
      <div
        role="group"
        aria-label="Filter kategori"
        className="flex flex-wrap gap-2"
      >
        <button
          type="button"
          onClick={() => setSelected(null)}
          aria-pressed={selected === null}
          className={cn(
            "rounded-full border px-4 py-1.5 text-sm transition-colors duration-150",
            selected === null
              ? "border-ink bg-ink text-paper"
              : "border-ink/15 text-ink/80 hover:bg-cream",
          )}
        >
          Semua
        </button>
        {SERVICE_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelected(cat === selected ? null : cat)}
            aria-pressed={selected === cat}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm transition-colors duration-150",
              selected === cat
                ? "border-ink bg-ink text-paper"
                : "border-ink/15 text-ink/80 hover:bg-cream",
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-ink/20 p-8 text-center">
          <p className="text-sm text-ink/60">
            Belum ada desain di kategori ini.
          </p>
          <button
            type="button"
            onClick={() => setSelected(null)}
            className="mt-3 text-sm text-blush-deep underline underline-offset-4"
          >
            Lihat semua kategori
          </button>
        </div>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((svc) => (
            <li key={svc.id} className="relative">
              <Link
                href={`/booking?layanan=${svc.id}`}
                className="group flex h-full flex-col rounded-2xl border border-ink/10 bg-white p-5 transition-colors duration-150 hover:border-blush"
              >
                <div className="flex items-start justify-between">
                  <span
                    aria-hidden="true"
                    className="nail-tip relative block h-28 w-16"
                    style={{ backgroundColor: svc.swatch }}
                  >
                    <span className="absolute bottom-4 left-2.5 top-4 w-2 rounded-full bg-white/40" />
                  </span>
                  <p className="font-mono text-[11px] text-camel">
                    {svc.category}
                  </p>
                </div>
                <h2 className="mt-4 text-sm font-semibold">{svc.name}</h2>
                <p className="mt-1 line-clamp-2 text-pretty text-xs text-ink/60">
                  {svc.description}
                </p>
                <p className="mt-4 flex items-center justify-between border-t border-ink/10 pt-3 text-xs text-ink/70">
                  <span className="font-mono tabular-nums">{rupiah(svc.price)}</span>
                  <span className="font-mono">±{svc.duration_minutes} mnt</span>
                </p>
              </Link>
              {booked.some((b) => b.service_id === svc.id && b.status !== "cancelled") && (
                <span className="absolute right-4 top-4 rounded-full bg-camel/20 px-2 py-0.5 font-mono text-[10px] text-camel">
                  PERNAH DIPESAN
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
