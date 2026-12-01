"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CheckCircle2, LogOut } from "lucide-react";
import { SERVICES } from "@/lib/data";
import { dateLabel, dateLong, rupiah, timeLabel, toISODate } from "@/lib/format";
import { upcomingDates } from "@/lib/slots";
import {
  refreshStore,
  updateBookingStatus,
  useArtists,
  useBookings,
  useServiceOverride,
} from "@/lib/store";
import { useMounted } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";

interface ArtistIdentity {
  email: string;
  name: string;
  artistId: string;
}

export function ArtistDashboard() {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [sessionUser, setSessionUser] = useState<ArtistIdentity | null>(null);
  const [dateChoice, setDateChoice] = useState("");
  const [flash, setFlash] = useState("");

  const mounted = useMounted();
  const bookings = useBookings();
  const services = useServiceOverride() ?? SERVICES;
  const artists = useArtists();

  function showFlash(msg: string) {
    setFlash(msg);
    window.setTimeout(() => setFlash(""), 2500);
  }

  useEffect(() => {
    let cancelled = false;
    async function checkSession() {
      try {
        const res = await fetch("/api/auth/artist", { cache: "no-store" });
        const data = (await res.json()) as {
          authenticated?: boolean;
          artistId?: string | null;
          user?: ArtistIdentity | null;
        };
        if (!cancelled) {
          if (data.authenticated && data.user) {
            setSessionUser(data.user);
            void refreshStore();
          } else {
            setSessionUser(null);
          }
        }
      } catch {
        if (!cancelled) setSessionUser(null);
      } finally {
        if (!cancelled) setCheckingAuth(false);
      }
    }
    void checkSession();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!mounted || checkingAuth) {
    return (
      <div className="mt-6 h-40 animate-pulse rounded-2xl bg-mist" aria-hidden="true" />
    );
  }

  const artist = sessionUser
    ? artists.find((a) => a.id === sessionUser.artistId && a.is_active)
    : undefined;

  if (!artist || !sessionUser) {
    return (
      <div className="mt-8 max-w-md rounded-2xl border border-dashed border-line bg-surface p-8 text-center">
        <p className="text-sm text-navy/65">
          Kamu belum masuk sebagai stilis, atau sesi sudah berakhir.
        </p>
        <Link
          href="/artist/login"
          className="mt-4 inline-block rounded-full bg-cobalt px-5 py-2.5 text-sm font-semibold text-surface transition-colors hover:bg-cobalt-deep"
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
    (b) =>
      b.artist_id === artist.id &&
      b.booking_date === today &&
      b.status !== "cancelled",
  );
  const myDay = bookings
    .filter((b) => b.artist_id === artist.id && b.booking_date === activeDate)
    .sort((a, b) => a.booking_time.localeCompare(b.booking_time));

  async function handleComplete(bookingId: string, bookingCode: string) {
    try {
      await updateBookingStatus(bookingId, "completed");
      showFlash(`Pesanan ${bookingCode} ditandai selesai.`);
    } catch (err) {
      showFlash(
        err instanceof Error ? err.message : "Gagal memperbarui status pesanan.",
      );
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/artist", { method: "DELETE" });
    setSessionUser(null);
    await refreshStore();
    router.push("/artist/login");
  }

  return (
    <div className="mt-6 space-y-8">
      {flash && (
        <p
          role="status"
          className="rounded-xl border border-cobalt/25 bg-mist px-4 py-3 text-sm font-medium text-cobalt"
        >
          {flash}
        </p>
      )}

      {/* Kartu profil */}
      <section
        aria-labelledby="art-profil"
        className="rounded-3xl border border-line bg-surface p-6 shadow-2xs"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative size-16 shrink-0 overflow-hidden rounded-full border-2 border-mist">
              <Image
                src={artist.avatar_url || "/images/artist-larissa.jpg"}
                alt={artist.name}
                fill
                sizes="64px"
                className="object-cover"
              />
            </div>
            <div>
              <h2 id="art-profil" className="font-display text-2xl font-semibold text-navy">
                {artist.name}
              </h2>
              <p className="mt-0.5 font-mono text-[11px] text-cobalt">
                {sessionUser.email}
              </p>
              <p className="mt-0.5 text-xs text-navy/65">{artist.bio}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-porcelain px-3.5 py-2 text-xs font-medium text-navy transition-colors hover:bg-mist"
          >
            <LogOut size={14} aria-hidden="true" />
            Keluar
          </button>
        </div>
        <p className="mt-4 inline-flex rounded-full bg-mist px-3 py-1 font-mono text-xs tabular-nums text-cobalt">
          HARI INI — {myToday.length} order aktif · {dateLabel(today)}
        </p>
      </section>

      {/* Pemilih tanggal */}
      <section aria-labelledby="art-jadwal">
        <h2 id="art-jadwal" className="font-display text-2xl font-semibold text-navy">
          Jadwal pesanan saya
        </h2>
        <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
          {dates.map((iso) => {
            const count = bookings.filter(
              (b) =>
                b.artist_id === artist.id &&
                b.booking_date === iso &&
                b.status !== "cancelled",
            ).length;
            return (
              <button
                key={iso}
                type="button"
                aria-pressed={activeDate === iso}
                onClick={() => setDateChoice(iso)}
                className={cn(
                  "shrink-0 rounded-xl border px-3 py-2 font-mono text-xs transition-colors duration-150",
                  activeDate === iso
                    ? "border-cobalt bg-cobalt text-surface"
                    : "border-line bg-surface text-navy hover:bg-mist",
                )}
              >
                {dateLabel(iso)}
                {count > 0 && (
                  <span
                    className={cn(
                      "ml-1.5 font-semibold",
                      activeDate === iso ? "text-surface" : "text-cobalt",
                    )}
                  >
                    ·{count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <p className="mt-3 font-mono text-xs text-navy/55">
          {dateLong(activeDate)}
        </p>

        {myDay.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-dashed border-line bg-surface p-8 text-center">
            <p className="text-sm text-navy/60">
              Belum ada pesanan di tanggal ini.
            </p>
          </div>
        ) : (
          <ul className="mt-4 space-y-3">
            {myDay.map((b) => {
              const svc = services.find((s) => s.id === b.service_id);
              const isImageRef =
                Boolean(b.custom_design_url) &&
                b.custom_design_url!.startsWith("http");

              return (
                <li
                  key={b.id}
                  className="grid gap-3 rounded-2xl border border-line bg-surface p-4 sm:grid-cols-[auto_1fr_auto] sm:items-center"
                >
                  <span className="rounded-lg bg-mist px-2.5 py-1 font-mono text-sm font-medium text-cobalt">
                    {timeLabel(b.booking_time)}
                  </span>
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-navy">
                      {b.customer_name}
                      <StatusBadge status={b.status} />
                    </p>
                    <p className="mt-0.5 text-xs text-navy/65">
                      {svc?.name ?? "—"} · ±{svc?.duration_minutes} mnt ·{" "}
                      <span className="font-mono tabular-nums">
                        {rupiah(b.total_price)}
                      </span>
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-navy/50">
                      {b.customer_phone}
                      {b.customer_email ? ` · ${b.customer_email}` : ""}
                      {b.custom_design_url && !isImageRef
                        ? ` · ref: ${b.custom_design_url}`
                        : ""}
                    </p>
                    {isImageRef && (
                      <div className="mt-2 flex items-center gap-2.5">
                        <a
                          href={b.custom_design_url}
                          target="_blank"
                          rel="noreferrer"
                          className="block overflow-hidden rounded-lg border border-line"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={b.custom_design_url}
                            alt={`Referensi desain ${b.customer_name}`}
                            className="size-14 object-cover"
                          />
                        </a>
                        <span className="text-[11px] text-navy/55">
                          Klik foto untuk perbesar referensi desain
                        </span>
                      </div>
                    )}
                    {b.notes && (
                      <p className="mt-2 rounded-lg bg-porcelain px-2.5 py-1.5 text-xs text-navy/75">
                        Catatan: {b.notes}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className="font-mono text-xs text-navy/45">
                      {b.booking_code}
                    </span>
                    {b.status === "confirmed" && (
                      <button
                        type="button"
                        onClick={() => void handleComplete(b.id, b.booking_code)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-cobalt px-3.5 py-1.5 text-xs font-medium text-surface transition-colors hover:bg-cobalt-deep"
                      >
                        <CheckCircle2 size={13} aria-hidden="true" />
                        Tandai Selesai
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
