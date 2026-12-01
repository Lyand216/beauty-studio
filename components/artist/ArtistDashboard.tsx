"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  History,
  Lock,
  MessageCircle,
  X,
} from "lucide-react";
import { SERVICES } from "@/lib/data";
import {
  dateLabel,
  dateLong,
  endTimeLabel,
  rupiah,
  timeLabel,
  toISODate,
  waLink,
} from "@/lib/format";
import {
  refreshStore,
  updateBookingStatus,
  useArtists,
  useBookings,
  useServiceOverride,
  useSyncStatus,
} from "@/lib/store";
import { useMounted } from "@/lib/hooks";
import type { Booking, BookingStatus } from "@/lib/types";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/BrandLogo";
import { StatusBadge } from "@/components/StatusBadge";
import {
  DashboardShell,
  type DashboardNavItem,
} from "@/components/dashboard/DashboardShell";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";

interface ArtistIdentity {
  email: string;
  name: string;
  artistId: string;
}

type ArtistTab = "schedule" | "history";

const TAB_META: Record<ArtistTab, { title: string; description: string }> = {
  schedule: {
    title: "Jadwal Terbooking Saya",
    description: "Hanya menampilkan tanggal dan jam pesanan yang diarahkan ke kamu.",
  },
  history: {
    title: "Riwayat Layanan Selesai",
    description: "Arsip pesanan yang sudah selesai kamu kerjakan.",
  },
};

export function ArtistDashboard() {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [sessionUser, setSessionUser] = useState<ArtistIdentity | null>(null);
  const [activeTab, setActiveTab] = useState<ArtistTab>("schedule");

  const [dateScope, setDateScope] = useState<"upcoming" | "all">("upcoming");
  const [statusFilter, setStatusFilter] = useState<BookingStatus | "all">("all");
  const [selectedDate, setSelectedDate] = useState<string>("all");
  const [confirmComplete, setConfirmComplete] = useState<Booking | null>(null);
  const [flash, setFlash] = useState<{ type: "ok" | "err"; text: string } | null>(
    null,
  );

  const mounted = useMounted();
  const bookings = useBookings();
  const services = useServiceOverride() ?? SERVICES;
  const artists = useArtists();
  const syncStatus = useSyncStatus();

  function showFlash(text: string, type: "ok" | "err" = "ok") {
    setFlash({ text, type });
    window.setTimeout(() => setFlash(null), 3200);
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
      <div className="flex min-h-dvh items-center justify-center bg-porcelain px-4">
        <div className="w-full max-w-md space-y-3">
          <div className="h-12 animate-pulse rounded-2xl bg-mist" />
          <div className="h-36 animate-pulse rounded-3xl bg-mist" />
        </div>
      </div>
    );
  }

  const artist = sessionUser
    ? artists.find((a) => a.id === sessionUser.artistId && a.is_active)
    : undefined;

  if (!artist || !sessionUser) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-porcelain px-4 py-10">
        <div className="w-full max-w-md rounded-3xl border border-line bg-surface p-8 text-center shadow-sm">
          <div className="mx-auto flex w-fit items-center gap-2.5">
            <BrandLogo />
            <span className="font-display text-base font-bold tracking-tight text-navy">
              BEAUTY STUDIO
            </span>
          </div>
          <span className="mx-auto mt-6 flex size-12 items-center justify-center rounded-2xl bg-mist text-cobalt">
            <Lock size={20} aria-hidden="true" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-semibold text-navy">
            Masuk sebagai Stilis
          </h1>
          <p className="mt-1.5 text-pretty text-sm text-navy/65">
            Sesi belum aktif atau sudah berakhir. Masuk untuk melihat jadwal
            pesanan terbooking milikmu.
          </p>
          <Link
            href="/artist/login"
            className="mt-6 inline-flex w-full items-center justify-center rounded-full bg-cobalt px-6 py-3 text-sm font-semibold text-surface transition-colors hover:bg-cobalt-deep"
          >
            Ke Halaman Login Stilis
          </Link>
        </div>
      </div>
    );
  }

  const today = toISODate(new Date());
  const serviceMap = new Map(services.map((s) => [s.id, s]));

  const myBookings = bookings.filter((b) => b.artist_id === artist.id);
  const myUpcomingActive = myBookings.filter(
    (b) => b.booking_date >= today && b.status !== "cancelled",
  );
  const myConfirmedReady = myBookings.filter(
    (b) => b.status === "confirmed" && b.booking_date >= today,
  );
  const myCompleted = myBookings
    .filter((b) => b.status === "completed")
    .sort((a, b) =>
      a.booking_date === b.booking_date
        ? b.booking_time.localeCompare(a.booking_time)
        : b.booking_date.localeCompare(a.booking_date),
    );
  const completedTotalValue = myCompleted.reduce((s, b) => s + b.total_price, 0);

  // Strictly ONLY booked dates & booked times for this artist
  const baseSchedule = myBookings
    .filter((b) => b.status !== "cancelled")
    .filter((b) => (dateScope === "upcoming" ? b.booking_date >= today : true))
    .filter((b) => statusFilter === "all" || b.status === statusFilter)
    .sort((a, b) =>
      a.booking_date === b.booking_date
        ? a.booking_time.localeCompare(b.booking_time)
        : a.booking_date.localeCompare(b.booking_date),
    );

  const bookedDates = Array.from(
    new Set(baseSchedule.map((b) => b.booking_date)),
  ).sort();
  const countByDate = new Map<string, number>();
  for (const b of baseSchedule) {
    countByDate.set(b.booking_date, (countByDate.get(b.booking_date) ?? 0) + 1);
  }

  const effectiveSelectedDate =
    selectedDate !== "all" && bookedDates.includes(selectedDate)
      ? selectedDate
      : "all";

  const visibleSchedule =
    effectiveSelectedDate === "all"
      ? baseSchedule
      : baseSchedule.filter((b) => b.booking_date === effectiveSelectedDate);

  const groupedSchedule = new Map<string, Booking[]>();
  for (const b of visibleSchedule) {
    const arr = groupedSchedule.get(b.booking_date) ?? [];
    arr.push(b);
    groupedSchedule.set(b.booking_date, arr);
  }

  async function handleComplete(booking: Booking) {
    try {
      await updateBookingStatus(booking.id, "completed");
      showFlash(`Pesanan ${booking.booking_code} ditandai selesai.`);
    } catch (err) {
      showFlash(
        err instanceof Error ? err.message : "Gagal memperbarui status pesanan.",
        "err",
      );
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/artist", { method: "DELETE" });
    setSessionUser(null);
    await refreshStore();
    router.push("/artist/login");
  }

  const navItems: DashboardNavItem[] = [
    {
      id: "schedule",
      label: "Jadwal Terbooking",
      icon: <CalendarCheck size={17} aria-hidden="true" />,
      badge: myUpcomingActive.length,
    },
    {
      id: "history",
      label: "Riwayat Selesai",
      icon: <History size={17} aria-hidden="true" />,
      badge: myCompleted.length,
    },
  ];

  const meta = TAB_META[activeTab];

  return (
    <DashboardShell
      portalLabel="Ruang Stilis"
      pageTitle={meta.title}
      pageDescription={meta.description}
      navItems={navItems}
      activeNav={activeTab}
      onSelectNav={(id) => setActiveTab(id as ArtistTab)}
      user={{
        name: artist.name,
        email: sessionUser.email,
        roleLabel: "Stilis",
        avatarUrl: artist.avatar_url || "/images/artist-larissa.jpg",
      }}
      syncStatus={syncStatus}
      onRefresh={() => void refreshStore()}
      onLogout={() => void handleLogout()}
    >
      {flash && (
        <div
          role="status"
          className={cn(
            "mb-6 flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-medium",
            flash.type === "err"
              ? "border-cobalt/35 bg-mist text-cobalt"
              : "border-plum/30 bg-plum-soft text-plum",
          )}
        >
          <span>{flash.text}</span>
          <button
            type="button"
            onClick={() => setFlash(null)}
            aria-label="Tutup notifikasi"
            className="rounded-lg p-1 opacity-70 hover:opacity-100"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* ==================== TAB 1: JADWAL TERBOOKING ==================== */}
      {activeTab === "schedule" && (
        <div className="space-y-6">
          {/* KPI Strip */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-line bg-surface p-5 shadow-2xs">
              <p className="text-xs font-medium text-navy/60">
                Jadwal Terbooking Mendatang
              </p>
              <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-navy">
                {myUpcomingActive.length}
              </p>
              <p className="mt-1 text-xs text-navy/50">
                Di {new Set(myUpcomingActive.map((b) => b.booking_date)).size} tanggal aktif
              </p>
            </div>

            <div className="rounded-2xl border border-line bg-surface p-5 shadow-2xs">
              <p className="text-xs font-medium text-navy/60">
                Siap Dikerjakan (Terkonfirmasi)
              </p>
              <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-cobalt">
                {myConfirmedReady.length}
              </p>
              <p className="mt-1 text-xs text-navy/50">
                DP sudah terverifikasi
              </p>
            </div>

            <div className="rounded-2xl border border-line bg-surface p-5 shadow-2xs">
              <p className="text-xs font-medium text-navy/60">Total Selesai</p>
              <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-plum">
                {myCompleted.length}
              </p>
              <p className="mt-1 text-xs text-navy/50">
                Senilai {rupiah(completedTotalValue)}
              </p>
            </div>
          </div>

          {/* Filter Toolbar */}
          <div className="rounded-3xl border border-line bg-surface p-4 shadow-2xs sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDateScope("upcoming");
                    setSelectedDate("all");
                  }}
                  className={cn(
                    "rounded-full border px-4 py-1.5 text-xs font-medium transition-colors",
                    dateScope === "upcoming"
                      ? "border-navy bg-navy text-surface"
                      : "border-line bg-porcelain text-navy/75 hover:bg-mist",
                  )}
                >
                  Mendatang
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDateScope("all");
                    setSelectedDate("all");
                  }}
                  className={cn(
                    "rounded-full border px-4 py-1.5 text-xs font-medium transition-colors",
                    dateScope === "all"
                      ? "border-navy bg-navy text-surface"
                      : "border-line bg-porcelain text-navy/75 hover:bg-mist",
                  )}
                >
                  Semua Tanggal
                </button>
              </div>

              <select
                aria-label="Filter status pesanan"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as BookingStatus | "all")
                }
                className="rounded-xl border border-line bg-porcelain px-3.5 py-2 text-xs font-medium text-navy focus:border-cobalt focus:bg-surface"
              >
                <option value="all">Semua status aktif</option>
                <option value="confirmed">Terkonfirmasi</option>
                <option value="pending">Menunggu Konfirmasi</option>
                <option value="completed">Selesai</option>
              </select>
            </div>

            {/* Strictly Booked Date Pills */}
            {bookedDates.length > 0 && (
              <div className="mt-4 flex items-center gap-2 overflow-x-auto border-t border-line/70 pt-4 pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedDate("all")}
                  aria-pressed={effectiveSelectedDate === "all"}
                  className={cn(
                    "shrink-0 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
                    effectiveSelectedDate === "all"
                      ? "border-cobalt bg-cobalt text-surface"
                      : "border-line bg-porcelain text-navy/75 hover:border-cobalt/40",
                  )}
                >
                  Semua tanggal terbooking ({baseSchedule.length})
                </button>
                {bookedDates.map((iso) => {
                  const active = effectiveSelectedDate === iso;
                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => setSelectedDate(iso)}
                      aria-pressed={active}
                      className={cn(
                        "shrink-0 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
                        active
                          ? "border-cobalt bg-cobalt text-surface"
                          : "border-line bg-porcelain text-navy/75 hover:border-cobalt/40 hover:text-cobalt",
                      )}
                    >
                      {dateLabel(iso)} · {countByDate.get(iso) ?? 0}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Grouped by Booked Dates -> Booked Times Only */}
          {groupedSchedule.size === 0 ? (
            <div className="rounded-3xl border border-dashed border-line bg-surface p-12 text-center">
              <p className="text-sm font-medium text-navy/70">
                Belum ada tanggal dan jam yang terbooking untuk kamu saat ini.
              </p>
              {dateScope === "upcoming" && (
                <button
                  type="button"
                  onClick={() => setDateScope("all")}
                  className="mt-3 text-xs font-semibold text-cobalt underline underline-offset-4"
                >
                  Lihat riwayat semua tanggal terbooking
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {Array.from(groupedSchedule.entries()).map(([dateIso, dayBookings]) => (
                <section key={dateIso} className="space-y-3">
                  <div className="flex items-center justify-between gap-2 px-1">
                    <h2 className="font-display text-lg font-semibold text-navy">
                      {dateLong(dateIso)}
                    </h2>
                    <span className="rounded-full bg-mist px-3 py-0.5 font-mono text-xs font-medium text-cobalt">
                      {dayBookings.length} jam terbooking
                    </span>
                  </div>

                  <ul className="space-y-3">
                    {dayBookings.map((b) => {
                      const svc = serviceMap.get(b.service_id);
                      const dur = svc?.duration_minutes ?? 60;
                      const isImageRef =
                        Boolean(b.custom_design_url) &&
                        b.custom_design_url!.startsWith("http");

                      return (
                        <li
                          key={b.id}
                          className="rounded-2xl border border-line bg-surface p-4 shadow-2xs sm:p-5"
                        >
                          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                            <div className="flex items-start gap-4">
                              <div className="shrink-0 rounded-2xl border border-cobalt/20 bg-mist px-3.5 py-2.5 text-center">
                                <p className="inline-flex items-center gap-1 font-mono text-sm font-semibold text-cobalt">
                                  <Clock size={13} aria-hidden="true" />
                                  {timeLabel(b.booking_time)}
                                </p>
                                <p className="mt-0.5 font-mono text-[11px] text-navy/60">
                                  s.d. {endTimeLabel(b.booking_time, dur)}
                                </p>
                              </div>

                              <div className="min-w-0 space-y-1.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="text-base font-semibold text-navy">
                                    {b.customer_name}
                                  </p>
                                  <StatusBadge status={b.status} />
                                  <span className="rounded-md bg-porcelain px-2 py-0.5 font-mono text-xs text-navy/65">
                                    {b.booking_code}
                                  </span>
                                </div>

                                <p className="flex flex-wrap items-center gap-2 text-xs text-navy/75">
                                  <span
                                    aria-hidden="true"
                                    className="lacquer-dot inline-block size-2.5 rounded-full"
                                    style={{ backgroundColor: svc?.swatch ?? "#8c2d52" }}
                                  />
                                  <span className="font-medium text-navy">
                                    {svc?.name ?? b.service_id}
                                  </span>
                                  <span>· ±{dur} mnt</span>
                                  <span className="font-mono">
                                    · {rupiah(b.total_price)}
                                  </span>
                                </p>

                                <div className="flex flex-wrap items-center gap-3 text-xs text-navy/60">
                                  <a
                                    href={waLink(
                                      b.customer_phone.replace(/^0/, "62"),
                                      `Halo ${b.customer_name}, saya ${artist.name} dari Beauty Studio untuk reservasi ${b.booking_code}.`,
                                    )}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 font-mono text-cobalt hover:underline"
                                  >
                                    <MessageCircle size={12} aria-hidden="true" />
                                    {b.customer_phone}
                                  </a>
                                  {b.customer_email && (
                                    <span className="font-mono">{b.customer_email}</span>
                                  )}
                                </div>

                                {b.notes && (
                                  <p className="mt-2 rounded-xl border border-line/70 bg-porcelain px-3 py-2 text-xs text-navy/85">
                                    Catatan klien: {b.notes}
                                  </p>
                                )}

                                {isImageRef && (
                                  <div className="mt-2 flex items-center gap-3">
                                    <a
                                      href={b.custom_design_url}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="block overflow-hidden rounded-xl border border-line"
                                    >
                                      {/* eslint-disable-next-line @next/next/no-img-element */}
                                      <img
                                        src={b.custom_design_url}
                                        alt={`Referensi desain ${b.customer_name}`}
                                        className="size-16 object-cover"
                                      />
                                    </a>
                                    <span className="text-xs text-navy/60">
                                      Klik foto untuk perbesar referensi desain
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center md:flex-col md:items-end">
                              {b.status === "confirmed" && (
                                <button
                                  type="button"
                                  onClick={() => setConfirmComplete(b)}
                                  className="inline-flex items-center gap-1.5 rounded-full bg-cobalt px-4 py-2 text-xs font-semibold text-surface transition-colors hover:bg-cobalt-deep"
                                >
                                  <CheckCircle2 size={14} aria-hidden="true" />
                                  Tandai Selesai
                                </button>
                              )}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          )}

          <ConfirmDialog
            open={confirmComplete !== null}
            title={`Tandai pesanan ${confirmComplete?.booking_code} selesai?`}
            description="Pastikan perawatan kuku klien telah selesai sebelum mengubah status."
            confirmLabel="Ya, tandai selesai"
            onConfirm={() => {
              if (confirmComplete) {
                void handleComplete(confirmComplete);
              }
              setConfirmComplete(null);
            }}
            onClose={() => setConfirmComplete(null)}
          />
        </div>
      )}

      {/* ==================== TAB 2: RIWAYAT SELESAI ==================== */}
      {activeTab === "history" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-line bg-surface p-5 shadow-2xs">
              <p className="text-xs font-medium text-navy/60">
                Total Pesanan Selesai
              </p>
              <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-plum">
                {myCompleted.length}
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-surface p-5 shadow-2xs">
              <p className="text-xs font-medium text-navy/60">
                Total Nilai Layanan Ditangani
              </p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-navy sm:text-3xl">
                {rupiah(completedTotalValue)}
              </p>
            </div>
          </div>

          {myCompleted.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-line bg-surface p-12 text-center">
              <p className="text-sm text-navy/65">
                Belum ada pesanan yang selesai dikerjakan.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {myCompleted.map((b) => {
                const svc = serviceMap.get(b.service_id);
                const dur = svc?.duration_minutes ?? 60;
                return (
                  <li
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-4 shadow-2xs"
                  >
                    <div className="flex items-center gap-4">
                      <div className="rounded-xl bg-porcelain px-3 py-2 text-center">
                        <p className="font-mono text-[11px] font-medium text-navy/65">
                          {dateLabel(b.booking_date)}
                        </p>
                        <p className="font-mono text-xs font-semibold text-navy">
                          {timeLabel(b.booking_time)} – {endTimeLabel(b.booking_time, dur)}
                        </p>
                      </div>
                      <div>
                        <p className="flex items-center gap-2 text-sm font-semibold text-navy">
                          {b.customer_name}
                          <StatusBadge status={b.status} />
                        </p>
                        <p className="mt-0.5 text-xs text-navy/65">
                          {svc?.name ?? b.service_id} · ±{dur} mnt ·{" "}
                          <span className="font-mono">{b.booking_code}</span>
                        </p>
                      </div>
                    </div>
                    <p className="font-mono text-sm font-semibold tabular-nums text-navy">
                      {rupiah(b.total_price)}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </DashboardShell>
  );
}
