"use client";

import Link from "next/link";
import { useState } from "react";
import { LogOut } from "lucide-react";
import { ARTISTS, SERVICES } from "@/lib/data";
import { dateLabel, dateLong, rupiah, timeLabel, toISODate } from "@/lib/format";
import { upcomingDates } from "@/lib/slots";
import { useBookings } from "@/lib/store";
import { useMounted } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";
import { ARTIST_SESSION_KEY } from "./ArtistLogin";

export function ArtistDashboard() {
  const [loggedOut, setLoggedOut] = useState(false);
  const [dateChoice, setDateChoice] = useState("");

  const mounted = useMounted();
  const bookings = useBookings();

  if (!mounted) {
    return <div className="mt-4 h-40 animate-pulse rounded-2xl bg-cream/70" aria-hidden="true" />;
  }

  const sessionArtist = loggedOut
    ? null
    : window.sessionStorage.getItem(ARTIST_SESSION_KEY);
  const artist = ARTISTS.find((a) => a.id === sessionArtist && a.is_active);

  /* Belum login / tanpa sesi */
  if (!artist) {
    return (
      <div className="mt-8 max-w-md rounded-2xl border border-dashed border-ink/20 p-6 text-center">
        <p className="text-sm text-ink/60">
          Kamu belum masuk sebagai stilis, atau sesi sudah berakhir.
        </p>
        <Link
          href="/artist/login"
          className="mt-3 inline-block rounded-full bg-ink px-5 py-2.5 text-sm text-paper transition-colors duration-150 hover:bg-blush-deep"
        >
          Ke halaman login
        </Link>
      </div>
    );
  }

  const today = toISODate(new Date());
  const dates = upcomingDates(14, true);
  const activeDate = dateChoice || today;

  const myToday = bookings.filter(
    (b) => b.artist_id === artist.id && b.booking_date === today && b.status !== "cancelled",
  );
  const myDay = bookings
    .filter((b) => b.artist_id === artist.id && b.booking_date === activeDate)
    .sort((a, b) => a.booking_time.localeCompare(b.booking_time));

  function initials(name: string) {
    return name.split(" ").map((p) => p[0]).slice(0, 2).join("");
  }

  return (
    <div className="mt-6 space-y-8">
      {/* Kartu profil */}
      <section aria-labelledby="art-profil" className="rounded-3xl bg-cream/60 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex size-12 items-center justify-center rounded-full bg-blush/30 font-display text-lg"
            >
              {initials(artist.name)}
            </span>
            <div>
              <h2 id="art-profil" className="font-display text-2xl">
                {artist.name}
              </h2>
              <p className="text-xs text-ink/60">{artist.bio}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setLoggedOut(true)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-ink/15 bg-paper px-3 py-2 text-xs transition-colors duration-150 hover:bg-cream"
          >
            <LogOut size={14} aria-hidden="true" />
            Keluar
          </button>
        </div>
        <p className="mt-3 font-mono text-xs tabular-nums text-ink/70">
          HARI INI — {myToday.length} order, tak terbatalkan ·{" "}
          {dateLabel(today)}
        </p>
      </section>

      {/* Pemilih tanggal */}
      <section aria-labelledby="art-jadwal">
        <h2 id="art-jadwal" className="font-display text-2xl">
          Jadwal pesanan saya
        </h2>
        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
          {dates.map((iso) => {
            const count = bookings.filter(
              (b) => b.artist_id === artist.id && b.booking_date === iso && b.status !== "cancelled",
            ).length;
            return (
              <button
                key={iso}
                type="button"
                aria-pressed={activeDate === iso}
                onClick={() => setDateChoice(iso)}
                className={cn(
                  "shrink-0 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] transition-colors duration-150",
                  activeDate === iso
                    ? "border-ink bg-ink text-paper"
                    : "border-ink/15 bg-white hover:bg-cream",
                )}
              >
                {dateLabel(iso)}
                {count > 0 && <span className="ml-1 text-blush-deep">·{count}</span>}
              </button>
            );
          })}
        </div>

        <p className="mt-2 font-mono text-[11px] text-ink/50">
          {dateLong(activeDate)}
        </p>

        {myDay.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-dashed border-ink/20 p-6 text-center">
            <p className="text-sm text-ink/60">
              Belum ada pesanan di tanggal ini. Santai dulu ☕
            </p>
          </div>
        ) : (
          <ul className="mt-3 space-y-3">
            {myDay.map((b) => {
              const svc = SERVICES.find((s) => s.id === b.service_id);
              return (
                <li
                  key={b.id}
                  className="grid gap-2 rounded-2xl border border-ink/10 bg-white p-4 sm:grid-cols-[auto_1fr_auto] sm:items-center"
                >
                  <span className="font-mono text-sm">{timeLabel(b.booking_time)}</span>
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                      {b.customer_name}
                      <StatusBadge status={b.status} />
                    </p>
                    <p className="text-xs text-ink/60">
                      {svc?.name ?? "—"} · ±{svc?.duration_minutes} mnt ·{" "}
                      <span className="font-mono tabular-nums">{rupiah(b.total_price)}</span>
                    </p>
                    <p className="font-mono text-[11px] text-ink/50">
                      {b.customer_phone}
                      {b.customer_email ? ` · ${b.customer_email}` : ""}
                      {b.custom_design_url ? ` · ref: ${b.custom_design_url}` : ""}
                    </p>
                    {b.notes && (
                      <p className="mt-1 rounded-lg bg-cream/70 px-2 py-1 text-xs text-ink/70">
                        Catatan: {b.notes}
                      </p>
                    )}
                  </div>
                  <span className="justify-self-end font-mono text-[11px] text-ink/40">
                    {b.booking_code}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
