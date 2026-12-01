"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Ban,
  Database,
  Lock,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import { SERVICES } from "@/lib/data";
import { dateLabel, dateLong, rupiah, timeLabel, toISODate } from "@/lib/format";
import { buildSlots, upcomingDates } from "@/lib/slots";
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
  useStorageMode,
  useSyncStatus,
} from "@/lib/store";
import { useMounted } from "@/lib/hooks";
import {
  SERVICE_CATEGORIES,
  type BookingStatus,
  type Service,
  type ServiceCategory,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { StatusBadge, STATUS_LABELS } from "@/components/StatusBadge";
import { ConfirmDialog } from "./ConfirmDialog";

const NEXT_STATUS: Partial<Record<BookingStatus, BookingStatus[]>> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["completed", "cancelled"],
};

const TRANSITION_ACTION: Record<
  BookingStatus,
  Partial<Record<BookingStatus, string>>
> = {
  pending: { confirmed: "Konfirmasi", cancelled: "Batalkan" },
  confirmed: { completed: "Tandai selesai", cancelled: "Batalkan" },
  completed: {},
  cancelled: {},
};

interface AdminIdentity {
  email: string;
  name: string;
  role: "owner" | "admin";
}

export function AdminDashboard() {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [sessionUser, setSessionUser] = useState<AdminIdentity | null>(null);

  const bookings = useBookings();
  const blocked = useBlockedSlots();
  const serviceOverride = useServiceOverride();
  const services = serviceOverride ?? SERVICES;
  const artists = useArtists();
  const storageMode = useStorageMode();
  const syncStatus = useSyncStatus();

  const [statusFilter, setStatusFilter] = useState<BookingStatus | "all">("all");
  const [artistFilter, setArtistFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<string>("");

  const [blockDate, setBlockDate] = useState<string>("");
  const [blockTime, setBlockTime] = useState<string>("");
  const [blockArtist, setBlockArtist] = useState<string>("all");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Service>>({});
  const [adding, setAdding] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Service | null>(null);
  const [flash, setFlash] = useState("");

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

  function requireFlash(msg: string) {
    setFlash(msg);
    window.setTimeout(() => setFlash(""), 3000);
  }

  if (!mounted || checkingAuth) {
    return (
      <div className="mt-6 h-40 animate-pulse rounded-2xl bg-mist" aria-hidden="true" />
    );
  }

  const today = toISODate(new Date());
  const dates = upcomingDates(14);
  const activeDate = dateFilter || today;

  async function handleAdminLogout() {
    await fetch("/api/auth/admin", { method: "DELETE" });
    setSessionUser(null);
    await refreshStore();
    router.push("/admin/login");
  }

  /* ---------- Gerbang autentikasi pengelola ---------- */
  if (!sessionUser) {
    return (
      <div className="mt-8 max-w-md rounded-3xl border border-dashed border-line bg-surface p-8 text-center">
        <span className="mx-auto flex size-11 items-center justify-center rounded-xl bg-mist text-cobalt">
          <Lock size={19} aria-hidden="true" />
        </span>
        <h2 className="mt-4 font-display text-2xl font-semibold text-navy">
          Akses Pengelola Diperlukan
        </h2>
        <p className="mt-1.5 text-pretty text-sm text-navy/65">
          Masuk dengan akun Owner atau Admin yang terdaftar untuk mengelola
          reservasi, jadwal, dan katalog layanan.
        </p>
        <Link
          href="/admin/login"
          className="mt-5 inline-flex items-center justify-center rounded-full bg-cobalt px-6 py-2.5 text-sm font-semibold text-surface transition-colors hover:bg-cobalt-deep"
        >
          Masuk ke Portal Pengelola
        </Link>
      </div>
    );
  }

  /* ---------- Statistik ---------- */
  const bookingsToday = bookings.filter((b) => b.booking_date === today);
  const revenueToday = bookingsToday
    .filter((b) => b.status !== "cancelled")
    .reduce(
      (sum, b) => sum + (b.status === "completed" ? b.total_price : b.dp_amount),
      0,
    );
  const slotsToday = buildSlots(activeDate, bookings, blocked, services, 60, artists);
  const filledSlots = slotsToday.filter((s) => s.is_booked).length;
  const pendingCount = bookings.filter((b) => b.status === "pending").length;

  const filteredBookings = bookings
    .filter((b) => statusFilter === "all" || b.status === statusFilter)
    .filter((b) => artistFilter === "all" || b.artist_id === artistFilter)
    .filter((b) => b.booking_date === activeDate)
    .sort((a, b) => a.booking_time.localeCompare(b.booking_time));

  async function setStatus(id: string, status: BookingStatus) {
    try {
      await updateBookingStatus(id, status);
      requireFlash(`Booking diperbarui ke "${STATUS_LABELS[status]}"`);
    } catch (err) {
      requireFlash(
        err instanceof Error ? err.message : "Gagal memperbarui status booking.",
      );
    }
  }

  async function addBlocked() {
    const chosenDate = blockDate || dates[0];
    if (!chosenDate || !blockTime) return;
    try {
      await addBlockedSlot({
        artist_id: blockArtist,
        date: chosenDate,
        time_slot: blockTime,
        reason: "Diblokir pengelola",
      });
      setBlockTime("");
      requireFlash("Slot diblokir.");
    } catch (err) {
      requireFlash(
        err instanceof Error ? err.message : "Gagal memblokir slot.",
      );
    }
  }

  async function handleUnblock(id: string) {
    try {
      await removeBlockedSlot(id);
      requireFlash("Blokir slot dibuka.");
    } catch (err) {
      requireFlash(
        err instanceof Error ? err.message : "Gagal membuka blokir slot.",
      );
    }
  }

  async function saveService(next: Service[], successMsg: string) {
    try {
      await saveServiceOverride(next);
      requireFlash(successMsg);
      return true;
    } catch (err) {
      requireFlash(
        err instanceof Error ? err.message : "Gagal menyimpan layanan.",
      );
      return false;
    }
  }

  return (
    <div className="mt-6 space-y-10">
      {/* Storage status banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-xs">
        <div className="flex items-center gap-2.5">
          <Database
            size={15}
            className={storageMode === "supabase" ? "text-cobalt" : "text-plum"}
            aria-hidden="true"
          />
          {storageMode === "supabase" ? (
            <span className="font-medium text-navy">
              Database-First · Supabase PostgreSQL{" "}
              <span className="font-mono text-navy/55">({syncStatus})</span>
            </span>
          ) : (
            <span className="font-medium text-plum">
              Supabase belum dikonfigurasi — periksa environment variables.
            </span>
          )}
          <span className="hidden rounded-full bg-mist px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-wider text-cobalt sm:inline-flex">
            {sessionUser.role} · {sessionUser.email}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {storageMode === "supabase" && (
            <button
              type="button"
              onClick={() => void refreshStore()}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-porcelain px-3 py-1.5 text-xs font-medium text-navy transition-colors hover:bg-mist"
            >
              <RefreshCw
                size={12}
                className={syncStatus === "syncing" ? "animate-spin" : ""}
                aria-hidden="true"
              />
              Muat ulang
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleAdminLogout()}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-porcelain px-3 py-1.5 text-xs font-medium text-navy transition-colors hover:bg-mist"
          >
            <LogOut size={13} aria-hidden="true" />
            Keluar
          </button>
        </div>
      </div>

      {flash && (
        <p
          role="status"
          className="rounded-xl border border-cobalt/25 bg-mist px-4 py-3 text-sm font-medium text-cobalt"
        >
          {flash}
        </p>
      )}

      {/* Statistik */}
      <section aria-labelledby="statistik">
        <h2 id="statistik" className="font-display text-2xl font-semibold text-navy">
          Ringkasan hari ini, {dateLong(today)}
        </h2>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Booking hari ini", value: String(bookingsToday.length) },
            { label: "Pendapatan hari ini*", value: rupiah(revenueToday) },
            {
              label: `Slot terisi / kosong (${dateLabel(activeDate)})`,
              value: `${filledSlots} / ${slotsToday.length - filledSlots}`,
            },
            { label: "Menunggu konfirmasi", value: String(pendingCount) },
          ].map((stat) => (
            <li
              key={stat.label}
              className="rounded-2xl border border-line bg-surface p-5 shadow-2xs"
            >
              <p className="text-xs text-navy/60">{stat.label}</p>
              <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-navy">
                {stat.value}
              </p>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[11px] text-navy/50">
          * Pendapatan = DP untuk booking berjalan, total untuk yang selesai.
        </p>
      </section>

      {/* Manajemen booking */}
      <section aria-labelledby="jadwal">
        <h2 id="jadwal" className="font-display text-2xl font-semibold text-navy">
          Jadwal & status booking
        </h2>

        <div className="mt-4 flex gap-1.5 overflow-x-auto pb-1">
          {dates.map((iso) => (
            <button
              key={iso}
              type="button"
              aria-pressed={activeDate === iso}
              onClick={() => setDateFilter(iso)}
              className={cn(
                "shrink-0 rounded-xl border px-3 py-2 font-mono text-xs transition-colors duration-150",
                activeDate === iso
                  ? "border-cobalt bg-cobalt text-surface"
                  : "border-line bg-surface text-navy hover:bg-mist",
              )}
            >
              {dateLabel(iso)}
            </button>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
          <label className="flex items-center gap-2 text-xs">
            <span className="text-navy/60">Stilis</span>
            <select
              value={artistFilter}
              onChange={(e) => setArtistFilter(e.target.value)}
              className="rounded-xl border border-line bg-surface px-3 py-1.5 text-navy"
            >
              <option value="all">Semua stilis</option>
              {artists.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-xs">
            <span className="text-navy/60">Status</span>
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as BookingStatus | "all")
              }
              className="rounded-xl border border-line bg-surface px-3 py-1.5 text-navy"
            >
              <option value="all">Semua status</option>
              {SERVICE_CATEGORIES.length > 0 &&
                Object.entries(STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
            </select>
          </label>
          <p className="ml-auto font-mono text-xs text-navy/55">
            {filteredBookings.length} booking pada {dateLabel(activeDate)}
          </p>
        </div>

        {filteredBookings.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-line bg-surface p-8 text-center">
            <p className="text-sm text-navy/60">
              Belum ada booking pada tanggal/filter ini.
            </p>
          </div>
        ) : (
          <ul className="mt-4 space-y-3">
            {filteredBookings.map((b) => {
              const svc = services.find((s) => s.id === b.service_id);
              const acts = NEXT_STATUS[b.status] ?? [];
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
                      {svc?.name} ·{" "}
                      {artists.find((a) => a.id === b.artist_id)?.name} ·{" "}
                      <span className="font-mono">{b.booking_code}</span> ·{" "}
                      <span className="font-mono">{b.customer_phone}</span>
                    </p>
                    {b.custom_design_url && b.custom_design_url.startsWith("http") && (
                      <div className="mt-2 flex items-center gap-2">
                        <a
                          href={b.custom_design_url}
                          target="_blank"
                          rel="noreferrer"
                          className="block overflow-hidden rounded-lg border border-line"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={b.custom_design_url}
                            alt={`Referensi ${b.customer_name}`}
                            className="size-12 object-cover"
                          />
                        </a>
                        <span className="text-[11px] text-navy/55">
                          Foto referensi desain
                        </span>
                      </div>
                    )}
                    {b.notes && (
                      <p className="mt-1.5 rounded-lg bg-porcelain px-2.5 py-1.5 text-xs text-navy/75">
                        {b.notes}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {acts.map((nextStatus) => (
                      <button
                        key={nextStatus}
                        type="button"
                        onClick={() => void setStatus(b.id, nextStatus)}
                        className={cn(
                          "rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors duration-150",
                          nextStatus === "cancelled"
                            ? "border border-line bg-surface text-navy/70 hover:bg-mist"
                            : "bg-cobalt text-surface hover:bg-cobalt-deep",
                        )}
                      >
                        {TRANSITION_ACTION[b.status]?.[nextStatus]}
                      </button>
                    ))}
                    {acts.length === 0 && (
                      <span className="font-mono text-[11px] text-navy/40">
                        tidak ada aksi
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Manajemen slot */}
      <section aria-labelledby="slot">
        <h2 id="slot" className="font-display text-2xl font-semibold text-navy">
          Blokir slot & jam
        </h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void addBlocked();
          }}
          className="mt-4 grid gap-3 rounded-2xl border border-line bg-surface p-5 sm:flex sm:flex-wrap sm:items-end"
        >
          <div className="w-full sm:w-auto">
            <label htmlFor="blk-tgl" className="block text-xs text-navy/60">
              Tanggal
            </label>
            <select
              id="blk-tgl"
              value={blockDate || dates[0]}
              onChange={(e) => setBlockDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-line bg-porcelain px-3 py-2 text-sm text-navy sm:w-auto"
            >
              {dates.map((iso) => (
                <option key={iso} value={iso}>
                  {dateLabel(iso)}
                </option>
              ))}
            </select>
          </div>
          <div className="w-full sm:w-auto">
            <label htmlFor="blk-jam" className="block text-xs text-navy/60">
              Jam
            </label>
            <select
              id="blk-jam"
              value={blockTime}
              onChange={(e) => setBlockTime(e.target.value)}
              required
              className="mt-1 w-full rounded-xl border border-line bg-porcelain px-3 py-2 text-sm text-navy sm:w-auto"
            >
              <option value="" disabled>
                pilih jam
              </option>
              {[...new Set(slotsToday.map((s) => s.time_slot))].map((t) => (
                <option key={t} value={t}>
                  {timeLabel(t)}
                </option>
              ))}
            </select>
          </div>
          <div className="w-full sm:w-auto">
            <label htmlFor="blk-art" className="block text-xs text-navy/60">
              Stilis
            </label>
            <select
              id="blk-art"
              value={blockArtist}
              onChange={(e) => setBlockArtist(e.target.value)}
              className="mt-1 w-full rounded-xl border border-line bg-porcelain px-3 py-2 text-sm text-navy sm:w-auto"
            >
              <option value="all">Semua stilis</option>
              {artists.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-navy px-4 py-2.5 text-sm font-medium text-surface transition-colors hover:bg-cobalt sm:w-auto sm:py-2"
          >
            <Ban size={14} aria-hidden="true" />
            Blokir slot
          </button>
        </form>

        {blocked.length === 0 ? (
          <p className="mt-3 text-sm text-navy/50">Tidak ada slot yang diblokir.</p>
        ) : (
          <ul className="mt-3 flex flex-wrap gap-2">
            {blocked.map((b) => (
              <li
                key={b.id}
                className="flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs text-navy"
              >
                <span className="font-mono">
                  {dateLabel(b.date)} · {timeLabel(b.time_slot)} ·{" "}
                  {b.artist_id === "all"
                    ? "semua stilis"
                    : artists.find((a) => a.id === b.artist_id)?.name}
                </span>
                <button
                  type="button"
                  aria-label={`Buka blokir ${b.time_slot} pada ${b.date}`}
                  onClick={() => void handleUnblock(b.id)}
                  className="rounded-full p-1 text-navy/50 hover:bg-mist hover:text-navy"
                >
                  <X size={12} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* CRUD layanan */}
      <section aria-labelledby="layanan-crud">
        <div className="flex items-center justify-between">
          <h2 id="layanan-crud" className="font-display text-2xl font-semibold text-navy">
            Layanan & harga
          </h2>
          <button
            type="button"
            onClick={() => {
              setAdding(true);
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
            className="inline-flex items-center gap-1.5 rounded-full bg-cobalt px-4 py-2 text-sm font-medium text-surface transition-colors hover:bg-cobalt-deep"
          >
            <Plus size={14} aria-hidden="true" />
            Tambah layanan
          </button>
        </div>

        {adding && (
          <div className="mt-4 rounded-2xl border border-cobalt bg-surface p-5">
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
                void saveService([newService, ...services], "Layanan ditambahkan.");
                setAdding(false);
                setEditingId(null);
              }}
            />
          </div>
        )}

        <ul className="mt-4 space-y-2.5">
          {services.map((svc) => {
            const editing = editingId === svc.id;
            if (editing) {
              return (
                <li
                  key={svc.id}
                  className="rounded-2xl border border-cobalt bg-surface p-5"
                >
                  <ServiceForm
                    form={editForm}
                    onChange={setEditForm}
                    onCancel={() => setEditingId(null)}
                    onSubmit={() => {
                      void saveService(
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
                className="flex items-center gap-3.5 rounded-2xl border border-line bg-surface p-3"
              >
                <div className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-mist">
                  <Image
                    src={svc.image_url ?? "/images/cat-gel-polish.jpg"}
                    alt={svc.name}
                    fill
                    sizes="48px"
                    className="object-cover"
                  />
                </div>
                <span
                  aria-hidden="true"
                  className="lacquer-dot size-3 shrink-0 rounded-full"
                  style={{ backgroundColor: svc.swatch }}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-navy">
                    {svc.name}
                  </p>
                  <p className="font-mono text-[11px] text-navy/55">
                    {svc.category} · ±{svc.duration_minutes} mnt ·{" "}
                    <span className="tabular-nums">{rupiah(svc.price)}</span>
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={`Edit layanan ${svc.name}`}
                  onClick={() => {
                    setEditingId(svc.id);
                    setEditForm({ ...svc });
                  }}
                  className="rounded-full p-2 text-navy/60 hover:bg-mist hover:text-cobalt"
                >
                  <Pencil size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={`Hapus layanan ${svc.name}`}
                  onClick={() => setConfirmDelete(svc)}
                  className="rounded-full p-2 text-navy/60 hover:bg-plum-soft hover:text-plum"
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>

        <ConfirmDialog
          open={confirmDelete !== null}
          title={`Hapus "${confirmDelete?.name}"?`}
          description="Layanan hilang dari katalog pelanggan. Tindakan ini tidak bisa dibatalkan."
          confirmLabel="Hapus"
          onConfirm={() => {
            if (confirmDelete) {
              void saveService(
                services.filter((s) => s.id !== confirmDelete.id),
                "Layanan dihapus.",
              );
            }
            setConfirmDelete(null);
          }}
          onClose={() => setConfirmDelete(null)}
        />
      </section>
    </div>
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
