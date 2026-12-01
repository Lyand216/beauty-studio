"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Ban,
  CalendarCheck,
  CalendarOff,
  CheckCircle2,
  Clock,
  LayoutDashboard,
  Lock,
  MessageCircle,
  Pencil,
  Plus,
  Search,
  Sparkles,
  TrendingUp,
  Trash2,
  X,
} from "lucide-react";
import { SERVICES } from "@/lib/data";
import {
  HOURS_SLOTS,
  dateLabel,
  dateLong,
  endTimeLabel,
  rupiah,
  timeLabel,
  toISODate,
  waLink,
} from "@/lib/format";
import { upcomingDates } from "@/lib/slots";
import {
  addBlockedSlot,
  refreshStore,
  removeBlockedSlot,
  saveServiceOverride,
  updateBookingStatus,
  useArtists,
  useBlockedSlots,
  useBookings,
  useServiceOverride,
  useSyncStatus,
} from "@/lib/store";
import { useMounted } from "@/lib/hooks";
import {
  SERVICE_CATEGORIES,
  type Booking,
  type BookingStatus,
  type Service,
  type ServiceCategory,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/BrandLogo";
import { StatusBadge, STATUS_LABELS } from "@/components/StatusBadge";
import {
  DashboardShell,
  type DashboardNavItem,
} from "@/components/dashboard/DashboardShell";
import { ConfirmDialog } from "./ConfirmDialog";

interface AdminIdentity {
  email: string;
  name: string;
  role: "owner" | "admin";
}

type AdminTab = "overview" | "schedule" | "blocked" | "services" | "analytics";

const TAB_META: Record<AdminTab, { title: string; description: string }> = {
  overview: {
    title: "Ringkasan Studio",
    description: "Pantau antrean konfirmasi dan jadwal terbooking terdekat.",
  },
  schedule: {
    title: "Jadwal Terbooking",
    description: "Hanya menampilkan hari, tanggal, dan jam yang memiliki reservasi.",
  },
  blocked: {
    title: "Blokir Slot & Libur",
    description: "Tutup jam tertentu untuk satu stilis atau seluruh studio.",
  },
  services: {
    title: "Layanan & Harga",
    description: "Kelola daftar layanan, durasi pengerjaan, dan harga katalog.",
  },
  analytics: {
    title: "Laporan Bisnis",
    description: "Ringkasan omzet, DP masuk, dan performa stilis serta kategori.",
  },
};

export function AdminDashboard() {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [sessionUser, setSessionUser] = useState<AdminIdentity | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");

  const bookings = useBookings();
  const blocked = useBlockedSlots();
  const serviceOverride = useServiceOverride();
  const services = serviceOverride ?? SERVICES;
  const artists = useArtists();
  const syncStatus = useSyncStatus();

  // Schedule filters (strictly booked dates & times)
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<BookingStatus | "all">("all");
  const [artistFilter, setArtistFilter] = useState<string>("all");
  const [dateScope, setDateScope] = useState<"upcoming" | "all">("upcoming");
  const [selectedDate, setSelectedDate] = useState<string>("all");
  const [confirmCancel, setConfirmCancel] = useState<Booking | null>(null);

  // Blocked slots form
  const [blockDate, setBlockDate] = useState<string>("");
  const [blockTime, setBlockTime] = useState<string>("");
  const [blockArtist, setBlockArtist] = useState<string>("all");
  const [blockReason, setBlockReason] = useState<string>("");

  // Services CRUD
  const [serviceCatFilter, setServiceCatFilter] = useState<ServiceCategory | "all">("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Service>>({});
  const [adding, setAdding] = useState(false);
  const [confirmDeleteService, setConfirmDeleteService] = useState<Service | null>(null);

  const [flash, setFlash] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const mounted = useMounted();

  useEffect(() => {
    let cancelled = false;
    async function checkSession() {
      try {
        const res = await fetch("/api/auth/admin", { cache: "no-store" });
        const data = (await res.json()) as {
          authenticated?: boolean;
          user?: AdminIdentity | null;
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

  function showFlash(text: string, type: "ok" | "err" = "ok") {
    setFlash({ text, type });
    window.setTimeout(() => setFlash(null), 3200);
  }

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

  async function handleAdminLogout() {
    await fetch("/api/auth/admin", { method: "DELETE" });
    setSessionUser(null);
    await refreshStore();
    router.push("/admin/login");
  }

  /* ---------- Standalone Auth Required Card ---------- */
  if (!sessionUser) {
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
            Akses Pengelola Diperlukan
          </h1>
          <p className="mt-1.5 text-pretty text-sm text-navy/65">
            Masuk dengan akun Owner atau Admin yang terdaftar untuk mengelola
            jadwal terbooking, layanan, dan laporan studio.
          </p>
          <Link
            href="/admin/login"
            className="mt-6 inline-flex w-full items-center justify-center rounded-full bg-cobalt px-6 py-3 text-sm font-semibold text-surface transition-colors hover:bg-cobalt-deep"
          >
            Masuk ke Portal Pengelola
          </Link>
        </div>
      </div>
    );
  }

  const today = toISODate(new Date());
  const blockableDates = upcomingDates(30, true);
  const serviceMap = new Map(services.map((s) => [s.id, s]));
  const artistMap = new Map(artists.map((a) => [a.id, a]));

  /* ---------- Overview & Executive Metrics ---------- */
  const upcomingActive = bookings
    .filter((b) => b.booking_date >= today && b.status !== "cancelled")
    .sort((a, b) =>
      a.booking_date === b.booking_date
        ? a.booking_time.localeCompare(b.booking_time)
        : a.booking_date.localeCompare(b.booking_date),
    );
  const pendingBookings = bookings.filter((b) => b.status === "pending");
  const confirmedBookings = bookings.filter((b) => b.status === "confirmed");
  const completedBookings = bookings.filter((b) => b.status === "completed");
  const cancelledBookings = bookings.filter((b) => b.status === "cancelled");

  const completedRevenue = completedBookings.reduce((s, b) => s + b.total_price, 0);
  const confirmedDpRevenue = confirmedBookings.reduce((s, b) => s + b.dp_amount, 0);
  const recordedRevenue = completedRevenue + confirmedDpRevenue;
  const remainingStudioBalance = confirmedBookings.reduce(
    (s, b) => s + Math.max(0, b.total_price - b.dp_amount),
    0,
  );

  /* ---------- Booked-Only Schedule Filtering ---------- */
  const qLower = searchQuery.trim().toLowerCase();
  const baseScheduleBookings = bookings
    .filter((b) => (dateScope === "upcoming" ? b.booking_date >= today : true))
    .filter((b) => statusFilter === "all" || b.status === statusFilter)
    .filter((b) => artistFilter === "all" || b.artist_id === artistFilter)
    .filter((b) => {
      if (!qLower) return true;
      return (
        b.booking_code.toLowerCase().includes(qLower) ||
        b.customer_name.toLowerCase().includes(qLower) ||
        b.customer_phone.toLowerCase().includes(qLower)
      );
    })
    .sort((a, b) =>
      a.booking_date === b.booking_date
        ? a.booking_time.localeCompare(b.booking_time)
        : a.booking_date.localeCompare(b.booking_date),
    );

  // Strictly ONLY dates that have matching bookings
  const bookedDates = Array.from(
    new Set(baseScheduleBookings.map((b) => b.booking_date)),
  ).sort();
  const countByDate = new Map<string, number>();
  for (const b of baseScheduleBookings) {
    countByDate.set(b.booking_date, (countByDate.get(b.booking_date) ?? 0) + 1);
  }

  const effectiveSelectedDate =
    selectedDate !== "all" && bookedDates.includes(selectedDate)
      ? selectedDate
      : "all";

  const visibleScheduleBookings =
    effectiveSelectedDate === "all"
      ? baseScheduleBookings
      : baseScheduleBookings.filter((b) => b.booking_date === effectiveSelectedDate);

  const groupedSchedule = new Map<string, Booking[]>();
  for (const b of visibleScheduleBookings) {
    const arr = groupedSchedule.get(b.booking_date) ?? [];
    arr.push(b);
    groupedSchedule.set(b.booking_date, arr);
  }

  /* ---------- Actions ---------- */
  async function setStatus(id: string, status: BookingStatus) {
    try {
      await updateBookingStatus(id, status);
      showFlash(`Booking diperbarui ke "${STATUS_LABELS[status]}".`);
    } catch (err) {
      showFlash(
        err instanceof Error ? err.message : "Gagal memperbarui status booking.",
        "err",
      );
    }
  }

  async function handleAddBlocked() {
    const chosenDate = blockDate || blockableDates[0];
    if (!chosenDate || !blockTime) return;
    try {
      await addBlockedSlot({
        artist_id: blockArtist,
        date: chosenDate,
        time_slot: blockTime,
        reason: blockReason.trim() || "Diblokir pengelola",
      });
      setBlockTime("");
      setBlockReason("");
      showFlash("Slot berhasil diblokir.");
    } catch (err) {
      showFlash(
        err instanceof Error ? err.message : "Gagal memblokir slot.",
        "err",
      );
    }
  }

  async function handleUnblock(id: string) {
    try {
      await removeBlockedSlot(id);
      showFlash("Blokir slot dibuka kembali.");
    } catch (err) {
      showFlash(
        err instanceof Error ? err.message : "Gagal membuka blokir slot.",
        "err",
      );
    }
  }

  async function saveServicesList(next: Service[], successMsg: string) {
    try {
      await saveServiceOverride(next);
      showFlash(successMsg);
      return true;
    } catch (err) {
      showFlash(
        err instanceof Error ? err.message : "Gagal menyimpan layanan.",
        "err",
      );
      return false;
    }
  }

  /* ---------- Sidebar Navigation Items ---------- */
  const navItems: DashboardNavItem[] = [
    {
      id: "overview",
      label: "Ringkasan",
      icon: <LayoutDashboard size={17} aria-hidden="true" />,
    },
    {
      id: "schedule",
      label: "Jadwal Terbooking",
      icon: <CalendarCheck size={17} aria-hidden="true" />,
      badge: pendingBookings.length,
    },
    {
      id: "blocked",
      label: "Blokir Slot",
      icon: <CalendarOff size={17} aria-hidden="true" />,
      badge: blocked.length,
    },
    {
      id: "services",
      label: "Layanan & Harga",
      icon: <Sparkles size={17} aria-hidden="true" />,
    },
    ...(sessionUser.role === "owner"
      ? [
          {
            id: "analytics",
            label: "Laporan Bisnis",
            icon: <TrendingUp size={17} aria-hidden="true" />,
          },
        ]
      : []),
  ];

  const meta = TAB_META[activeTab];
  const filteredServices =
    serviceCatFilter === "all"
      ? services
      : services.filter((s) => s.category === serviceCatFilter);

  return (
    <DashboardShell
      portalLabel={sessionUser.role === "owner" ? "Owner Workspace" : "Admin Studio"}
      pageTitle={meta.title}
      pageDescription={meta.description}
      navItems={navItems}
      activeNav={activeTab}
      onSelectNav={(id) => setActiveTab(id as AdminTab)}
      user={{
        name: sessionUser.name,
        email: sessionUser.email,
        roleLabel: sessionUser.role === "owner" ? "Owner" : "Admin",
      }}
      syncStatus={syncStatus}
      onRefresh={() => void refreshStore()}
      onLogout={() => void handleAdminLogout()}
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

      {/* ==================== TAB 1: RINGKASAN ==================== */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-line bg-surface p-5 shadow-2xs">
              <p className="text-xs font-medium text-navy/60">
                Booking Aktif Mendatang
              </p>
              <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-navy">
                {upcomingActive.length}
              </p>
              <p className="mt-1 text-xs text-navy/50">
                Pada {new Set(upcomingActive.map((b) => b.booking_date)).size} tanggal terbooking
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setStatusFilter("pending");
                setDateScope("upcoming");
                setSelectedDate("all");
                setActiveTab("schedule");
              }}
              className="rounded-2xl border border-line bg-surface p-5 text-left shadow-2xs transition-colors hover:border-cobalt/40 hover:bg-mist/30"
            >
              <p className="text-xs font-medium text-navy/60">
                Menunggu Konfirmasi
              </p>
              <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-cobalt">
                {pendingBookings.length}
              </p>
              <p className="mt-1 text-xs font-medium text-cobalt">
                Klik untuk tinjau antrean →
              </p>
            </button>

            <div className="rounded-2xl border border-line bg-surface p-5 shadow-2xs">
              <p className="text-xs font-medium text-navy/60">
                Pendapatan Tercatat
              </p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-navy sm:text-3xl">
                {rupiah(recordedRevenue)}
              </p>
              <p className="mt-1 text-xs text-navy/50">
                Lunas + DP terkonfirmasi
              </p>
            </div>

            <div className="rounded-2xl border border-line bg-surface p-5 shadow-2xs">
              <p className="text-xs font-medium text-navy/60">Layanan Selesai</p>
              <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-plum">
                {completedBookings.length}
              </p>
              <p className="mt-1 text-xs text-navy/50">
                Dari {bookings.length} total reservasi
              </p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
            {/* Nearest Booked Slots */}
            <section className="rounded-3xl border border-line bg-surface p-5 shadow-2xs sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-semibold text-navy">
                    Jadwal Terbooking Terdekat
                  </h2>
                  <p className="text-xs text-navy/55">
                    Slot aktif yang sudah memiliki reservasi
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter("all");
                    setDateScope("upcoming");
                    setActiveTab("schedule");
                  }}
                  className="rounded-full border border-line bg-porcelain px-3.5 py-1.5 text-xs font-medium text-navy transition-colors hover:border-cobalt/40 hover:text-cobalt"
                >
                  Lihat semua
                </button>
              </div>

              {upcomingActive.length === 0 ? (
                <div className="mt-5 rounded-2xl border border-dashed border-line bg-porcelain p-8 text-center">
                  <p className="text-sm text-navy/60">
                    Belum ada jadwal terbooking mendatang.
                  </p>
                </div>
              ) : (
                <ul className="mt-4 divide-y divide-line/70">
                  {upcomingActive.slice(0, 6).map((b) => {
                    const svc = serviceMap.get(b.service_id);
                    const art = artistMap.get(b.artist_id);
                    const dur = svc?.duration_minutes ?? 60;
                    return (
                      <li
                        key={b.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <div className="rounded-xl bg-mist px-3 py-2 text-center">
                            <p className="font-mono text-[11px] font-medium text-cobalt">
                              {dateLabel(b.booking_date)}
                            </p>
                            <p className="font-mono text-xs font-semibold text-navy">
                              {timeLabel(b.booking_time)}
                            </p>
                          </div>
                          <div className="min-w-0">
                            <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-navy">
                              <span className="truncate">{b.customer_name}</span>
                              <StatusBadge status={b.status} />
                            </p>
                            <p className="mt-0.5 truncate text-xs text-navy/60">
                              {svc?.name ?? "—"} (±{dur} mnt) · {art?.name ?? "—"} ·{" "}
                              <span className="font-mono">{b.booking_code}</span>
                            </p>
                          </div>
                        </div>

                        {b.status === "pending" && (
                          <button
                            type="button"
                            onClick={() => void setStatus(b.id, "confirmed")}
                            className="shrink-0 rounded-full bg-cobalt px-3.5 py-1.5 text-xs font-semibold text-surface transition-colors hover:bg-cobalt-deep"
                          >
                            Konfirmasi
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* Stylist Load */}
            <section className="rounded-3xl border border-line bg-surface p-5 shadow-2xs sm:p-6">
              <h2 className="font-display text-lg font-semibold text-navy">
                Beban Jadwal Stilis
              </h2>
              <p className="text-xs text-navy/55">
                Jumlah booking aktif mendatang per stilis
              </p>
              <ul className="mt-5 space-y-4">
                {artists.map((a) => {
                  const count = upcomingActive.filter(
                    (b) => b.artist_id === a.id,
                  ).length;
                  const pct =
                    upcomingActive.length > 0
                      ? Math.round((count / upcomingActive.length) * 100)
                      : 0;
                  return (
                    <li key={a.id} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <div className="flex items-center gap-2.5">
                          <div className="relative size-7 shrink-0 overflow-hidden rounded-full border border-line bg-mist">
                            <Image
                              src={a.avatar_url || "/images/artist-larissa.jpg"}
                              alt={a.name}
                              fill
                              sizes="28px"
                              className="object-cover"
                            />
                          </div>
                          <span className="font-medium text-navy">{a.name}</span>
                        </div>
                        <span className="font-mono text-xs font-semibold tabular-nums text-cobalt">
                          {count} slot
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-porcelain">
                        <div
                          className="h-full rounded-full bg-cobalt transition-all duration-300"
                          style={{ width: `${Math.max(count > 0 ? 10 : 0, pct)}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: JADWAL TERBOOKING ==================== */}
      {activeTab === "schedule" && (
        <div className="space-y-6">
          {/* Filters Toolbar */}
          <div className="rounded-3xl border border-line bg-surface p-4 shadow-2xs sm:p-5">
            <div className="grid gap-3 md:grid-cols-[1fr_auto_auto_auto]">
              <div className="relative">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-navy/45"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari kode booking, nama pelanggan, atau WA..."
                  className="w-full rounded-xl border border-line bg-porcelain py-2.5 pl-10 pr-3.5 text-sm text-navy placeholder:text-navy/40 focus:border-cobalt focus:bg-surface"
                />
              </div>

              <select
                aria-label="Filter rentang waktu"
                value={dateScope}
                onChange={(e) => {
                  setDateScope(e.target.value as "upcoming" | "all");
                  setSelectedDate("all");
                }}
                className="rounded-xl border border-line bg-porcelain px-3.5 py-2.5 text-sm text-navy focus:border-cobalt focus:bg-surface"
              >
                <option value="upcoming">Terbooking Mendatang</option>
                <option value="all">Semua Riwayat Tanggal</option>
              </select>

              <select
                aria-label="Filter stilis"
                value={artistFilter}
                onChange={(e) => setArtistFilter(e.target.value)}
                className="rounded-xl border border-line bg-porcelain px-3.5 py-2.5 text-sm text-navy focus:border-cobalt focus:bg-surface"
              >
                <option value="all">Semua stilis</option>
                {artists.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter status booking"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as BookingStatus | "all")
                }
                className="rounded-xl border border-line bg-porcelain px-3.5 py-2.5 text-sm text-navy focus:border-cobalt focus:bg-surface"
              >
                <option value="all">Semua status</option>
                {Object.entries(STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            {/* Strictly Booked Dates Pills */}
            {bookedDates.length > 0 && (
              <div className="mt-4 flex items-center gap-2 overflow-x-auto border-t border-line/70 pt-4 pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedDate("all")}
                  aria-pressed={effectiveSelectedDate === "all"}
                  className={cn(
                    "shrink-0 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
                    effectiveSelectedDate === "all"
                      ? "border-navy bg-navy text-surface"
                      : "border-line bg-porcelain text-navy/75 hover:border-navy/30",
                  )}
                >
                  Semua tanggal terbooking ({baseScheduleBookings.length})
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
                Tidak ada tanggal atau jam terbooking yang sesuai dengan filter.
              </p>
              {dateScope === "upcoming" && (
                <button
                  type="button"
                  onClick={() => setDateScope("all")}
                  className="mt-3 text-xs font-semibold text-cobalt underline underline-offset-4"
                >
                  Tampilkan semua riwayat tanggal terbooking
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
                      const art = artistMap.get(b.artist_id);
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
                            {/* Time & Core Info */}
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

                                <p className="flex flex-wrap items-center gap-2 text-xs text-navy/70">
                                  <span
                                    aria-hidden="true"
                                    className="lacquer-dot inline-block size-2.5 rounded-full"
                                    style={{ backgroundColor: svc?.swatch ?? "#8c2d52" }}
                                  />
                                  <span className="font-medium text-navy">
                                    {svc?.name ?? b.service_id}
                                  </span>
                                  <span>· ±{dur} mnt</span>
                                  <span>· Stilis: {art?.name ?? b.artist_id}</span>
                                </p>

                                <div className="flex flex-wrap items-center gap-3 text-xs text-navy/60">
                                  <a
                                    href={waLink(
                                      b.customer_phone.replace(/^0/, "62"),
                                      `Halo ${b.customer_name}, ini dari Beauty Studio terkait booking ${b.booking_code}.`,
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

                                <p className="font-mono text-xs text-navy/75">
                                  Total {rupiah(b.total_price)}{" "}
                                  <span className="text-plum">
                                    (DP 40%: {rupiah(b.dp_amount)})
                                  </span>
                                </p>

                                {b.notes && (
                                  <p className="mt-2 rounded-xl bg-porcelain px-3 py-2 text-xs text-navy/80">
                                    Catatan: {b.notes}
                                  </p>
                                )}

                                {isImageRef && (
                                  <div className="mt-2 flex items-center gap-2.5">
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
                                        className="size-14 object-cover"
                                      />
                                    </a>
                                    <span className="text-[11px] text-navy/55">
                                      Foto referensi desain pelanggan
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Actions */}
                            <div className="flex shrink-0 flex-wrap items-center gap-2 md:flex-col md:items-end">
                              {b.status === "pending" && (
                                <button
                                  type="button"
                                  onClick={() => void setStatus(b.id, "confirmed")}
                                  className="inline-flex items-center gap-1.5 rounded-full bg-cobalt px-4 py-2 text-xs font-semibold text-surface transition-colors hover:bg-cobalt-deep"
                                >
                                  <CheckCircle2 size={13} aria-hidden="true" />
                                  Konfirmasi
                                </button>
                              )}
                              {b.status === "confirmed" && (
                                <button
                                  type="button"
                                  onClick={() => void setStatus(b.id, "completed")}
                                  className="inline-flex items-center gap-1.5 rounded-full bg-navy px-4 py-2 text-xs font-semibold text-surface transition-colors hover:bg-cobalt"
                                >
                                  <CheckCircle2 size={13} aria-hidden="true" />
                                  Tandai Selesai
                                </button>
                              )}
                              {(b.status === "pending" || b.status === "confirmed") && (
                                <button
                                  type="button"
                                  onClick={() => setConfirmCancel(b)}
                                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-navy/70 transition-colors hover:border-cobalt/40 hover:bg-mist hover:text-cobalt"
                                >
                                  Batalkan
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
            open={confirmCancel !== null}
            title={`Batalkan booking ${confirmCancel?.booking_code}?`}
            description="Slot jadwal akan dibuka kembali dan booking ditandai dibatalkan."
            confirmLabel="Ya, batalkan"
            onConfirm={() => {
              if (confirmCancel) {
                void setStatus(confirmCancel.id, "cancelled");
              }
              setConfirmCancel(null);
            }}
            onClose={() => setConfirmCancel(null)}
          />
        </div>
      )}

      {/* ==================== TAB 3: BLOKIR SLOT ==================== */}
      {activeTab === "blocked" && (
        <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
          <section className="h-fit rounded-3xl border border-line bg-surface p-5 shadow-2xs sm:p-6">
            <h2 className="font-display text-lg font-semibold text-navy">
              Tambah Blokir Jadwal
            </h2>
            <p className="mt-1 text-xs text-navy/60">
              Nonaktifkan jam tertentu agar tidak bisa dipesan pelanggan.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleAddBlocked();
              }}
              className="mt-5 space-y-3.5"
            >
              <div>
                <label htmlFor="blk-tgl" className="block text-xs font-medium text-navy/75">
                  Tanggal
                </label>
                <select
                  id="blk-tgl"
                  value={blockDate || blockableDates[0]}
                  onChange={(e) => setBlockDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-line bg-porcelain px-3 py-2.5 text-sm text-navy"
                >
                  {blockableDates.map((iso) => (
                    <option key={iso} value={iso}>
                      {dateLong(iso)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="blk-jam" className="block text-xs font-medium text-navy/75">
                  Jam
                </label>
                <select
                  id="blk-jam"
                  value={blockTime}
                  onChange={(e) => setBlockTime(e.target.value)}
                  required
                  className="mt-1 w-full rounded-xl border border-line bg-porcelain px-3 py-2.5 text-sm text-navy"
                >
                  <option value="" disabled>
                    Pilih jam
                  </option>
                  {HOURS_SLOTS.map((t) => (
                    <option key={t} value={t}>
                      {timeLabel(t)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="blk-art" className="block text-xs font-medium text-navy/75">
                  Berlaku untuk Stilis
                </label>
                <select
                  id="blk-art"
                  value={blockArtist}
                  onChange={(e) => setBlockArtist(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-line bg-porcelain px-3 py-2.5 text-sm text-navy"
                >
                  <option value="all">Semua stilis</option>
                  {artists.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="blk-reason" className="block text-xs font-medium text-navy/75">
                  Alasan (opsional)
                </label>
                <input
                  id="blk-reason"
                  value={blockReason}
                  onChange={(e) => setBlockReason(e.target.value)}
                  placeholder="Istirahat, maintenance alat, cuti..."
                  className="mt-1 w-full rounded-xl border border-line bg-porcelain px-3 py-2.5 text-sm text-navy"
                />
              </div>
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-cobalt px-5 py-2.5 text-sm font-semibold text-surface transition-colors hover:bg-cobalt-deep"
              >
                <Ban size={15} aria-hidden="true" />
                Blokir Slot
              </button>
            </form>
          </section>

          <section className="rounded-3xl border border-line bg-surface p-5 shadow-2xs sm:p-6">
            <h2 className="font-display text-lg font-semibold text-navy">
              Daftar Slot Diblokir ({blocked.length})
            </h2>
            {blocked.length === 0 ? (
              <div className="mt-5 rounded-2xl border border-dashed border-line bg-porcelain p-10 text-center">
                <p className="text-sm text-navy/60">
                  Belum ada slot jadwal yang diblokir.
                </p>
              </div>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {blocked.map((b) => (
                  <li
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-porcelain px-4 py-3"
                  >
                    <div>
                      <p className="font-mono text-sm font-semibold text-navy">
                        {dateLong(b.date)} · {timeLabel(b.time_slot)}
                      </p>
                      <p className="mt-0.5 text-xs text-navy/65">
                        {b.artist_id === "all"
                          ? "Semua stilis"
                          : artistMap.get(b.artist_id)?.name ?? b.artist_id}
                        {b.reason ? ` — ${b.reason}` : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleUnblock(b.id)}
                      className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-navy transition-colors hover:border-cobalt/40 hover:text-cobalt"
                    >
                      <X size={13} aria-hidden="true" />
                      Buka blokir
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* ==================== TAB 4: LAYANAN & HARGA ==================== */}
      {activeTab === "services" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setServiceCatFilter("all")}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                  serviceCatFilter === "all"
                    ? "border-navy bg-navy text-surface"
                    : "border-line bg-surface text-navy/75 hover:bg-mist",
                )}
              >
                Semua ({services.length})
              </button>
              {SERVICE_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setServiceCatFilter(cat)}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                    serviceCatFilter === cat
                      ? "border-cobalt bg-cobalt text-surface"
                      : "border-line bg-surface text-navy/75 hover:bg-mist",
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setAdding(true);
                setEditingId(null);
                setEditForm({
                  name: "",
                  category: SERVICE_CATEGORIES[0],
                  price: 100000,
                  duration_minutes: 60,
                  description: "",
                  swatch: "#8C2D52",
                  image_url: "/images/cat-gel-polish.jpg",
                });
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-cobalt px-4 py-2 text-xs font-semibold text-surface transition-colors hover:bg-cobalt-deep"
            >
              <Plus size={14} aria-hidden="true" />
              Tambah Layanan
            </button>
          </div>

          {adding && (
            <div className="rounded-3xl border border-cobalt bg-surface p-5 shadow-2xs">
              <ServiceForm
                form={editForm}
                onChange={setEditForm}
                onCancel={() => setAdding(false)}
                onSubmit={() => {
                  const newService: Service = {
                    id: `svc-${Date.now().toString(36)}`,
                    name: editForm.name?.trim() || "Layanan baru",
                    category:
                      (editForm.category as ServiceCategory) ?? SERVICE_CATEGORIES[0],
                    price: Number(editForm.price) || 0,
                    duration_minutes: Number(editForm.duration_minutes) || 30,
                    description: editForm.description ?? "",
                    swatch: editForm.swatch || "#8C2D52",
                    image_url: editForm.image_url || "/images/cat-gel-polish.jpg",
                  };
                  void saveServicesList([newService, ...services], "Layanan ditambahkan.");
                  setAdding(false);
                }}
              />
            </div>
          )}

          <ul className="grid gap-3 md:grid-cols-2">
            {filteredServices.map((svc) => {
              const editing = editingId === svc.id;
              if (editing) {
                return (
                  <li
                    key={svc.id}
                    className="rounded-3xl border border-cobalt bg-surface p-5 md:col-span-2"
                  >
                    <ServiceForm
                      form={editForm}
                      onChange={setEditForm}
                      onCancel={() => setEditingId(null)}
                      onSubmit={() => {
                        void saveServicesList(
                          services.map((s) =>
                            s.id === svc.id
                              ? {
                                  ...s,
                                  name: editForm.name?.trim() || s.name,
                                  category:
                                    (editForm.category as ServiceCategory) ??
                                    s.category,
                                  price: Number(editForm.price) || s.price,
                                  duration_minutes:
                                    Number(editForm.duration_minutes) ||
                                    s.duration_minutes,
                                  description: editForm.description ?? s.description,
                                  swatch: editForm.swatch || s.swatch,
                                  image_url: editForm.image_url || s.image_url,
                                }
                              : s,
                          ),
                          "Layanan disimpan.",
                        );
                        setEditingId(null);
                      }}
                    />
                  </li>
                );
              }
              return (
                <li
                  key={svc.id}
                  className="flex items-center gap-3.5 rounded-2xl border border-line bg-surface p-4 shadow-2xs"
                >
                  <div className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-mist">
                    <Image
                      src={svc.image_url ?? "/images/cat-gel-polish.jpg"}
                      alt={svc.name}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="lacquer-dot size-3 shrink-0 rounded-full"
                        style={{ backgroundColor: svc.swatch }}
                      />
                      <p className="truncate text-sm font-semibold text-navy">
                        {svc.name}
                      </p>
                    </div>
                    <p className="mt-0.5 font-mono text-xs text-navy/60">
                      {svc.category} · ±{svc.duration_minutes} mnt
                    </p>
                    <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-cobalt">
                      {rupiah(svc.price)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Edit layanan ${svc.name}`}
                      onClick={() => {
                        setAdding(false);
                        setEditingId(svc.id);
                        setEditForm({ ...svc });
                      }}
                      className="rounded-full p-2 text-navy/60 hover:bg-mist hover:text-cobalt"
                    >
                      <Pencil size={15} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Hapus layanan ${svc.name}`}
                      onClick={() => setConfirmDeleteService(svc)}
                      className="rounded-full p-2 text-navy/60 hover:bg-mist hover:text-cobalt"
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          <ConfirmDialog
            open={confirmDeleteService !== null}
            title={`Hapus "${confirmDeleteService?.name}"?`}
            description="Layanan akan dihapus dari katalog pelanggan jika belum memiliki riwayat booking."
            confirmLabel="Hapus"
            onConfirm={() => {
              if (confirmDeleteService) {
                void saveServicesList(
                  services.filter((s) => s.id !== confirmDeleteService.id),
                  "Layanan dihapus.",
                );
              }
              setConfirmDeleteService(null);
            }}
            onClose={() => setConfirmDeleteService(null)}
          />
        </div>
      )}

      {/* ==================== TAB 5: LAPORAN BISNIS (OWNER ONLY) ==================== */}
      {activeTab === "analytics" && sessionUser.role === "owner" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-line bg-surface p-5 shadow-2xs">
              <p className="text-xs font-medium text-navy/60">Omzet Selesai (Lunas)</p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-navy">
                {rupiah(completedRevenue)}
              </p>
              <p className="mt-1 text-xs text-navy/50">
                {completedBookings.length} booking selesai
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-surface p-5 shadow-2xs">
              <p className="text-xs font-medium text-navy/60">DP Masuk (Terkonfirmasi)</p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-cobalt">
                {rupiah(confirmedDpRevenue)}
              </p>
              <p className="mt-1 text-xs text-navy/50">
                {confirmedBookings.length} booking berjalan
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-surface p-5 shadow-2xs">
              <p className="text-xs font-medium text-navy/60">Sisa Pelunasan Studio</p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-plum">
                {rupiah(remainingStudioBalance)}
              </p>
              <p className="mt-1 text-xs text-navy/50">
                Estimasi pelunasan di tempat
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-surface p-5 shadow-2xs">
              <p className="text-xs font-medium text-navy/60">Tingkat Penyelesaian</p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-navy">
                {bookings.length > 0
                  ? Math.round(
                      ((completedBookings.length + confirmedBookings.length) /
                        Math.max(1, bookings.length - cancelledBookings.length)) *
                        100,
                    )
                  : 0}
                %
              </p>
              <p className="mt-1 text-xs text-navy/50">
                {cancelledBookings.length} booking dibatalkan
              </p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Stylist Performance */}
            <section className="rounded-3xl border border-line bg-surface p-5 shadow-2xs sm:p-6">
              <h2 className="font-display text-lg font-semibold text-navy">
                Performa per Stilis
              </h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-line text-xs text-navy/55">
                      <th className="pb-2.5 font-medium">Stilis</th>
                      <th className="pb-2.5 text-right font-medium">Booking</th>
                      <th className="pb-2.5 text-right font-medium">Selesai</th>
                      <th className="pb-2.5 text-right font-medium">Nilai Aktif</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/60">
                    {artists.map((a) => {
                      const mine = bookings.filter(
                        (b) => b.artist_id === a.id && b.status !== "cancelled",
                      );
                      const done = mine.filter((b) => b.status === "completed");
                      const value = mine.reduce((s, b) => s + b.total_price, 0);
                      return (
                        <tr key={a.id}>
                          <td className="py-3 font-medium text-navy">{a.name}</td>
                          <td className="py-3 text-right font-mono tabular-nums text-navy/75">
                            {mine.length}
                          </td>
                          <td className="py-3 text-right font-mono tabular-nums text-plum">
                            {done.length}
                          </td>
                          <td className="py-3 text-right font-mono font-semibold tabular-nums text-navy">
                            {rupiah(value)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Category Breakdown */}
            <section className="rounded-3xl border border-line bg-surface p-5 shadow-2xs sm:p-6">
              <h2 className="font-display text-lg font-semibold text-navy">
                Performa Kategori Layanan
              </h2>
              <ul className="mt-4 space-y-3.5">
                {SERVICE_CATEGORIES.map((cat) => {
                  const matching = bookings.filter(
                    (b) =>
                      b.status !== "cancelled" &&
                      serviceMap.get(b.service_id)?.category === cat,
                  );
                  const value = matching.reduce((s, b) => s + b.total_price, 0);
                  const totalActiveCount = Math.max(
                    1,
                    bookings.filter((b) => b.status !== "cancelled").length,
                  );
                  const pct = Math.round((matching.length / totalActiveCount) * 100);
                  return (
                    <li key={cat} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-navy">{cat}</span>
                        <span className="font-mono tabular-nums text-navy/70">
                          {matching.length} booking · {rupiah(value)}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-porcelain">
                        <div
                          className="h-full rounded-full bg-plum"
                          style={{ width: `${Math.max(matching.length > 0 ? 8 : 0, pct)}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

/* ---------- Form layanan (tambah/edit) ---------- */
function ServiceForm({
  form,
  onChange,
  onSubmit,
  onCancel,
}: {
  form: Partial<Service>;
  onChange: (f: Partial<Service>) => void;
  onSubmit: () => void;
  onCancel: () => void;
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="grid gap-3.5 sm:grid-cols-2"
    >
      <div>
        <label className="block text-xs text-navy/60" htmlFor="svc-nama">
          Nama
        </label>
        <input
          id="svc-nama"
          value={form.name ?? ""}
          onChange={(e) => onChange({ ...form, name: e.target.value })}
          className="mt-1 w-full rounded-xl border border-line bg-porcelain px-3 py-2 text-sm text-navy"
          required
        />
      </div>
      <div>
        <label className="block text-xs text-navy/60" htmlFor="svc-kat">
          Kategori
        </label>
        <select
          id="svc-kat"
          value={form.category}
          onChange={(e) =>
            onChange({ ...form, category: e.target.value as ServiceCategory })
          }
          className="mt-1 w-full rounded-xl border border-line bg-porcelain px-3 py-2 text-sm text-navy"
        >
          {SERVICE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-xs text-navy/60" htmlFor="svc-harga">
          Harga (Rp)
        </label>
        <input
          id="svc-harga"
          type="number"
          min={0}
          step={5000}
          value={form.price ?? 0}
          onChange={(e) => onChange({ ...form, price: Number(e.target.value) })}
          className="mt-1 w-full rounded-xl border border-line bg-porcelain px-3 py-2 font-mono text-sm tabular-nums text-navy"
          required
        />
      </div>
      <div>
        <label className="block text-xs text-navy/60" htmlFor="svc-dur">
          Durasi (menit)
        </label>
        <input
          id="svc-dur"
          type="number"
          min={15}
          step={15}
          value={form.duration_minutes ?? 30}
          onChange={(e) =>
            onChange({ ...form, duration_minutes: Number(e.target.value) })
          }
          className="mt-1 w-full rounded-xl border border-line bg-porcelain px-3 py-2 font-mono text-sm tabular-nums text-navy"
          required
        />
      </div>
      <div className="sm:col-span-2">
        <label className="block text-xs text-navy/60" htmlFor="svc-desc">
          Deskripsi
        </label>
        <input
          id="svc-desc"
          value={form.description ?? ""}
          onChange={(e) => onChange({ ...form, description: e.target.value })}
          className="mt-1 w-full rounded-xl border border-line bg-porcelain px-3 py-2 text-sm text-navy"
        />
      </div>
      <div className="sm:col-span-2">
        <label className="block text-xs text-navy/60" htmlFor="svc-img">
          URL Gambar
        </label>
        <input
          id="svc-img"
          value={form.image_url ?? ""}
          onChange={(e) => onChange({ ...form, image_url: e.target.value })}
          placeholder="/images/cat-gel-polish.jpg"
          className="mt-1 w-full rounded-xl border border-line bg-porcelain px-3 py-2 font-mono text-xs text-navy"
        />
      </div>
      <div className="flex items-end gap-3 sm:col-span-2">
        <div>
          <label className="block text-xs text-navy/60" htmlFor="svc-sw">
            Warna swatch
          </label>
          <input
            id="svc-sw"
            type="color"
            value={form.swatch ?? "#8C2D52"}
            onChange={(e) => onChange({ ...form, swatch: e.target.value })}
            className="mt-1 size-9 cursor-pointer rounded-lg border border-line bg-porcelain p-1"
          />
        </div>
        <div className="ml-auto flex gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium text-navy hover:bg-mist"
          >
            Batal
          </button>
          <button
            type="submit"
            className="rounded-full bg-cobalt px-4 py-2 text-sm font-semibold text-surface transition-colors hover:bg-cobalt-deep"
          >
            Simpan
          </button>
        </div>
      </div>
    </form>
  );
}
