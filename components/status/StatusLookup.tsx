"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Search } from "lucide-react";
import { ARTISTS, SERVICES } from "@/lib/data";
import { dateLong, rupiah, timeLabel } from "@/lib/format";
import { findBookings, useServiceOverride } from "@/lib/store";
import type { Booking } from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";

function BookingCard({ booking }: { booking: Booking }) {
  const services = useServiceOverride() ?? SERVICES;
  const service = services.find((s) => s.id === booking.service_id);
  const artist = ARTISTS.find((a) => a.id === booking.artist_id);
  return (
    <li className="rounded-2xl border border-ink/10 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-sm font-medium">{booking.booking_code}</p>
        <StatusBadge status={booking.status} />
      </div>
      <dl className="mt-3 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
        <div className="flex justify-between gap-4 sm:block">
          <dt className="text-ink/50 sm:text-xs">Layanan</dt>
          <dd>{service?.name ?? "—"}</dd>
        </div>
        <div className="flex justify-between gap-4 sm:block">
          <dt className="text-ink/50 sm:text-xs">Stilis</dt>
          <dd>{artist?.name ?? "—"}</dd>
        </div>
        <div className="flex justify-between gap-4 sm:block">
          <dt className="text-ink/50 sm:text-xs">Jadwal</dt>
          <dd>
            {dateLong(booking.booking_date)} ·{" "}
            <span className="font-mono">{timeLabel(booking.booking_time)}</span>
          </dd>
        </div>
        <div className="flex justify-between gap-4 sm:block">
          <dt className="text-ink/50 sm:text-xs">Total</dt>
          <dd className="font-mono tabular-nums">{rupiah(booking.total_price)}</dd>
        </div>
      </dl>
      {booking.notes && (
        <p className="mt-2 rounded-lg bg-cream/70 px-3 py-2 text-xs text-ink/70">
          Catatan: {booking.notes}
        </p>
      )}
    </li>
  );
}

function LookupInner() {
  const params = useSearchParams();
  const kodeParam = params.get("kode");
  const [query, setQuery] = useState(kodeParam ?? "");
  // null = belum submit; string = query yang dijalankan
  const [searched, setSearched] = useState<string | null>(null);

  function run(value: string) {
    setSearched(value);
    setQuery(value);
  }

  const results =
    searched !== null
      ? findBookings(searched)
      : kodeParam
        ? findBookings(kodeParam)
        : null;

  return (
    <div className="mt-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(query);
        }}
        className="flex gap-2"
      >
        <label htmlFor="query" className="sr-only">
          Kode booking atau nomor WhatsApp
        </label>
        <input
          id="query"
          className="w-full rounded-xl border border-ink/15 bg-white px-4 py-3 font-mono text-sm"
          placeholder="MNK-8F32 atau 08xxxxxxxxxx"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button
          type="submit"
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-ink px-4 py-3 text-sm text-paper transition-colors duration-150 hover:bg-blush-deep"
        >
          <Search size={16} aria-hidden="true" />
          <span className="hidden sm:inline">Cari</span>
        </button>
      </form>

      {results && results.length > 0 ? (
        <ul className="mt-8 space-y-4">
          {results.map((b) => (
            <BookingCard key={b.id} booking={b} />
          ))}
        </ul>
      ) : query === "" && searched === null ? (
        <p className="mt-8 rounded-2xl border border-dashed border-ink/20 p-6 text-center text-sm text-ink/60">
          Hasil pencarian tampil di sini.
        </p>
      ) : (
        <div className="mt-8 rounded-2xl border border-dashed border-ink/20 p-6 text-center">
          <p className="text-sm text-ink/60">
            Tidak ada booking yang cocok. Cek lagi kode atau nomor, ya.
          </p>
          <Link
            href="/booking"
            className="mt-3 inline-block text-sm text-blush-deep underline underline-offset-4"
          >
            Buat booking baru
          </Link>
        </div>
      )}
    </div>
  );
}

export function StatusLookup() {
  return (
    <Suspense fallback={null}>
      <LookupInner />
    </Suspense>
  );
}
