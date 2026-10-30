"use client";

import { useState } from "react";
import { Ban, Lock, Pencil, Plus, Trash2, X } from "lucide-react";
import { ARTISTS, SERVICES, seedBookings } from "@/lib/data";
import { dateLabel, dateLong, rupiah, timeLabel, toISODate } from "@/lib/format";
import { buildSlots, upcomingDates } from "@/lib/slots";
import {
  addBlockedSlot,
  removeBlockedSlot,
  saveServiceOverride,
  clearServiceOverride,
  setBookings,
  setBlockedSlots,
  updateBookingStatus,
  useBlockedSlots,
  useBookings,
  useServiceOverride,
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

const ADMIN_CODE = "beauty2026";

/** Transisi status yang sah di dashboard */
const NEXT_STATUS: Partial<Record<BookingStatus, BookingStatus[]>> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["completed", "cancelled"],
};

/** Label aksi tombol (kata kerja, bukan hasil akhir) */
const TRANSITION_ACTION: Record<BookingStatus, Partial<Record<BookingStatus, string>>> = {
  pending: { confirmed: "Konfirmasi", cancelled: "Batalkan" },
  confirmed: { completed: "Tandai selesai", cancelled: "Batalkan" },
  completed: {},
  cancelled: {},
};

export function AdminDashboard() {
  const [gateGranted, setGateGranted] = useState(false);
  const [code, setCode] = useState("");
  const [gateError, setGateError] = useState("");

  const bookings = useBookings();
  const blocked = useBlockedSlots();
  const serviceOverride = useServiceOverride();
  const services = serviceOverride ?? SERVICES;

  // Filter & kalender (dihitung hanya setelah hidrasi)
  const [statusFilter, setStatusFilter] = useState<BookingStatus | "all">("all");
  const [artistFilter, setArtistFilter] = useState<string>("all");
  const dateChoice = useState<string>("");
  const [dateFilter, setDateFilter] = dateChoice;

  // Slot blocking form
  const [blockDate, setBlockDate] = useState<string>("");
  const [blockTime, setBlockTime] = useState<string>("");
  const [blockArtist, setBlockArtist] = useState<string>("all");

  // CRUD layanan
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Service>>({});
  const [adding, setAdding] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Service | null>(null);
  const [flash, setFlash] = useState("");

  const mounted = useMounted();
  const authorized =
    gateGranted ||
    (mounted && window.sessionStorage.getItem("beauty.admin") === "1");

  function requireFlash(msg: string) {
    setFlash(msg);
    window.setTimeout(() => setFlash(""), 2500);
  }

  if (!mounted) {
    return <div className="mt-4 h-40 animate-pulse rounded-2xl bg-ink/5" aria-hidden="true" />;
  }

  const today = toISODate(new Date());
  const dates = upcomingDates(14);
  const activeDate = dateFilter || today;

  /* ---------- Gerbang demo ---------- */
  if (!authorized) {
    return (
      <div className="mt-8 max-w-sm rounded-2xl border border-ink/10 bg-white p-6">
        <Lock size={20} className="text-ink/50" aria-hidden="true" />
        <h2 className="mt-3 font-display text-2xl">Area pengelola</h2>
        <p className="mt-1 text-pretty text-sm text-ink/60">
          Dashboard internal untuk demo/tugas. Masukkan kode akses demo.
        </p>
        <form
          className="mt-4 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (code.trim() === ADMIN_CODE) {
              window.sessionStorage.setItem("beauty.admin", "1");
              setGateGranted(true);
            } else {
              setGateError("Kode salah. Coba lagi.");
            }
          }}
        >
          <label htmlFor="kode-admin" className="sr-only">
            Kode akses demo
          </label>
          <input
            id="kode-admin"
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              setGateError("");
            }}
            aria-invalid={Boolean(gateError)}
            aria-describedby={gateError ? "gate-err" : undefined}
            className="w-full rounded-xl border border-ink/15 bg-paper px-3 py-2.5 font-mono text-sm"
            placeholder="Kode demo"
          />
          <button
            type="submit"
            className="shrink-0 rounded-xl bg-ink px-4 py-2.5 text-sm text-paper hover:bg-blush-deep transition-colors duration-150"
          >
            Masuk
          </button>
        </form>
        {gateError && (
          <p id="gate-err" role="alert" className="mt-2 text-xs font-medium">
            {gateError}
          </p>
        )}
        <p className="mt-3 font-mono text-[11px] text-ink/50">
          Untuk demo/tugas: kode = {ADMIN_CODE}
        </p>
      </div>
    );
  }

  /* ---------- Statistik ---------- */
  const bookingsToday = bookings.filter((b) => b.booking_date === today);
  const revenueToday = bookingsToday
    .filter((b) => b.status !== "cancelled")
    .reduce((sum, b) => sum + (b.status === "completed" ? b.total_price : b.dp_amount), 0);
  const slotsToday = buildSlots(activeDate, bookings, blocked);
  const filledSlots = slotsToday.filter((s) => s.is_booked).length;
  const pendingCount = bookings.filter((b) => b.status === "pending").length;

  const filteredBookings = bookings
    .filter((b) => statusFilter === "all" || b.status === statusFilter)
    .filter((b) => artistFilter === "all" || b.artist_id === artistFilter)
    .filter((b) => b.booking_date === activeDate)
    .sort((a, b) => a.booking_time.localeCompare(b.booking_time));

  function setStatus(id: string, status: BookingStatus) {
    updateBookingStatus(id, status);
    requireFlash(`Booking diperbarui ke "${STATUS_LABELS[status]}"`);
  }

  function addBlocked() {
    if (!blockDate || !blockTime) return;
    addBlockedSlot({
      artist_id: blockArtist,
      date: blockDate,
      time_slot: blockTime,
      reason: "Diblokir pengelola",
    });
    setBlockTime("");
    requireFlash("Slot diblokir.");
  }

  function saveService(next: Service[]) {
    saveServiceOverride(next);
  }

  return (
    <div className="mt-6 space-y-10">
      {flash && (
        <p role="status" className="rounded-xl bg-cream px-4 py-2.5 text-sm">
          {flash}
        </p>
      )}

      {/* Statistik */}
      <section aria-labelledby="statistik">
        <h2 id="statistik" className="font-display text-2xl">
          Hari ini, {dateLong(today)}
        </h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Booking hari ini", value: String(bookingsToday.length) },
            { label: "Pendapatan hari ini*", value: rupiah(revenueToday) },
            {
              label: `Slot terisi vs kosong (${dateLabel(activeDate)})`,
              value: `${filledSlots} / ${slotsToday.length - filledSlots}`,
            },
            { label: "Menunggu konfirmasi", value: String(pendingCount) },
          ].map((stat) => (
            <li key={stat.label} className="rounded-2xl bg-cream/60 p-4">
              <p className="text-xs text-ink/60">{stat.label}</p>
              <p className="mt-1 font-mono text-2xl tabular-nums">{stat.value}</p>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[11px] text-ink/50">
          * Pendapatan = DP untuk booking berjalan, total untuk yang selesai.
        </p>
      </section>

      {/* Manajemen booking */}
      <section aria-labelledby="jadwal">
        <h2 id="jadwal" className="font-display text-2xl">
          Jadwal & status booking
        </h2>

        <div className="mt-3 flex flex-wrap gap-2">
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {dates.map((iso) => (
              <button
                key={iso}
                type="button"
                aria-pressed={activeDate === iso}
                onClick={() => setDateFilter(iso)}
                className={cn(
                  "shrink-0 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] transition-colors duration-150",
                  activeDate === iso
                    ? "border-ink bg-ink text-paper"
                    : "border-ink/15 bg-white hover:bg-cream",
                )}
              >
                {dateLabel(iso)}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-2 flex flex-wrap gap-3 text-sm">
          <label className="flex items-center gap-2 text-xs">
            <span className="text-ink/60">Stilis</span>
            <select
              value={artistFilter}
              onChange={(e) => setArtistFilter(e.target.value)}
              className="rounded-lg border border-ink/15 bg-white px-2 py-1.5"
            >
              <option value="all">Semua stilis</option>
              {ARTISTS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-xs">
            <span className="text-ink/60">Status</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as BookingStatus | "all")}
              className="rounded-lg border border-ink/15 bg-white px-2 py-1.5"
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
          <p className="ml-auto self-center font-mono text-[11px] text-ink/50">
            {filteredBookings.length} booking pada {dateLabel(activeDate)}
          </p>
        </div>

        {filteredBookings.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-ink/20 p-6 text-center">
            <p className="text-sm text-ink/60">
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
                  className="grid gap-3 rounded-2xl border border-ink/10 bg-white p-4 sm:grid-cols-[auto_1fr_auto] sm:items-center"
                >
                  <span className="font-mono text-sm">{timeLabel(b.booking_time)}</span>
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                      {b.customer_name}
                      <StatusBadge status={b.status} />
                    </p>
                    <p className="text-xs text-ink/60">
                      {svc?.name} · {ARTISTS.find((a) => a.id === b.artist_id)?.name} ·{" "}
                      <span className="font-mono">{b.booking_code}</span> ·{" "}
                      <span className="font-mono">{b.customer_phone}</span>
                    </p>
                    {b.notes && (
                      <p className="mt-1 rounded-lg bg-cream/70 px-2 py-1 text-xs text-ink/70">
                        {b.notes}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {acts.map((nextStatus) => (
                      <button
                        key={nextStatus}
                        type="button"
                        onClick={() => setStatus(b.id, nextStatus)}
                        className={cn(
                          "rounded-full px-3 py-1.5 text-xs transition-colors duration-150",
                          nextStatus === "cancelled"
                            ? "border border-ink/20 text-ink/60 hover:bg-cream"
                            : "bg-blush text-ink hover:bg-blush-deep hover:text-paper",
                        )}
                      >
                        {TRANSITION_ACTION[b.status]?.[nextStatus]}
                      </button>
                    ))}
                    {acts.length === 0 && (
                      <span className="font-mono text-[11px] text-ink/40">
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
        <h2 id="slot" className="font-display text-2xl">
          Blokir slot & jam
        </h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addBlocked();
          }}
          className="mt-3 flex flex-wrap items-end gap-3 rounded-2xl bg-cream/50 p-4"
        >
          <div>
            <label htmlFor="blk-tgl" className="block text-xs text-ink/60">
              Tanggal
            </label>
            <select
              id="blk-tgl"
              value={blockDate || dates[0]}
              onChange={(e) => setBlockDate(e.target.value)}
              className="mt-1 rounded-lg border border-ink/15 bg-white px-2 py-1.5 text-sm"
            >
              {dates.map((iso) => (
                <option key={iso} value={iso}>
                  {dateLabel(iso)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="blk-jam" className="block text-xs text-ink/60">
              Jam
            </label>
            <select
              id="blk-jam"
              value={blockTime}
              onChange={(e) => setBlockTime(e.target.value)}
              required
              className="mt-1 rounded-lg border border-ink/15 bg-white px-2 py-1.5 text-sm"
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
          <div>
            <label htmlFor="blk-art" className="block text-xs text-ink/60">
              Stilis
            </label>
            <select
              id="blk-art"
              value={blockArtist}
              onChange={(e) => setBlockArtist(e.target.value)}
              className="mt-1 rounded-lg border border-ink/15 bg-white px-2 py-1.5 text-sm"
            >
              <option value="all">Semua stilis</option>
              {ARTISTS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-sm text-paper transition-colors duration-150 hover:bg-blush-deep"
          >
            <Ban size={14} aria-hidden="true" />
            Blokir slot
          </button>
        </form>

        {blocked.length === 0 ? (
          <p className="mt-3 text-sm text-ink/50">Tidak ada slot yang diblokir.</p>
        ) : (
          <ul className="mt-3 flex flex-wrap gap-2">
            {blocked.map((b) => (
              <li
                key={b.id}
                className="flex items-center gap-2 rounded-full border border-ink/15 bg-white px-3 py-1.5 text-xs"
              >
                <span className="font-mono">
                  {dateLabel(b.date)} · {timeLabel(b.time_slot)} ·{" "}
                  {b.artist_id === "all"
                    ? "semua stilis"
                    : ARTISTS.find((a) => a.id === b.artist_id)?.name}
                </span>
                <button
                  type="button"
                  aria-label={`Buka blokir ${b.time_slot} pada ${b.date}`}
                  onClick={() => {
                  removeBlockedSlot(b.id);
                }}
                  className="rounded-full p-1 text-ink/50 hover:bg-ink/10"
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
          <h2 id="layanan-crud" className="font-display text-2xl">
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
                swatch: "#E8A598",
              });
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-white px-3 py-1.5 text-sm hover:bg-cream"
          >
            <Plus size={14} aria-hidden="true" />
            Tambah
          </button>
        </div>

        {adding && (
          <ServiceForm
            form={editForm}
            onChange={setEditForm}
            onCancel={() => setAdding(false)}
            onSubmit={() => {
              const newService: Service = {
                id: `svc-${Date.now().toString(36)}`,
                name: editForm.name?.trim() || "Layanan baru",
                category: (editForm.category as ServiceCategory) ?? SERVICE_CATEGORIES[0],
                price: Number(editForm.price) || 0,
                duration_minutes: Number(editForm.duration_minutes) || 30,
                description: editForm.description ?? "",
                swatch: editForm.swatch || "#E8A598",
              };
              saveService([newService, ...services]);
              setAdding(false);
              setEditingId(null);
              requireFlash("Layanan ditambahkan.");
            }}
          />
        )}

        <ul className="mt-3 space-y-2">
          {services.map((svc) => {
            const editing = editingId === svc.id;
            if (editing) {
              return (
                <li key={svc.id} className="rounded-2xl border border-blush bg-white p-4">
                  <ServiceForm
                    form={editForm}
                    onChange={setEditForm}
                    onCancel={() => setEditingId(null)}
                    onSubmit={() => {
                      saveService(
                        services.map((s) =>
                          s.id === svc.id
                            ? {
                                ...s,
                                name: editForm.name?.trim() || s.name,
                                category: (editForm.category as ServiceCategory) ?? s.category,
                                price: Number(editForm.price) || s.price,
                                duration_minutes:
                                  Number(editForm.duration_minutes) || s.duration_minutes,
                                description: editForm.description ?? s.description,
                                swatch: editForm.swatch || s.swatch,
                              }
                            : s,
                        ),
                      );
                      setEditingId(null);
                      requireFlash("Layanan disimpan.");
                    }}
                  />
                </li>
              );
            }
            return (
              <li
                key={svc.id}
                className="flex items-center gap-3 rounded-2xl border border-ink/10 bg-white p-3"
              >
                <span
                  aria-hidden="true"
                  className="nail-tip block h-12 w-7 shrink-0"
                  style={{ backgroundColor: svc.swatch }}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{svc.name}</p>
                  <p className="font-mono text-[11px] text-ink/50">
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
                  className="rounded-full p-2 text-ink/60 hover:bg-cream"
                >
                  <Pencil size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={`Hapus layanan ${svc.name}`}
                  onClick={() => setConfirmDelete(svc)}
                  className="rounded-full p-2 text-ink/60 hover:bg-cream"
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
              saveService(services.filter((s) => s.id !== confirmDelete.id));
              requireFlash("Layanan dihapus.");
            }
            setConfirmDelete(null);
          }}
          onClose={() => setConfirmDelete(null)}
        />
      </section>

      <section aria-labelledby="reset">
        <h2 id="reset" className="sr-only">
          Reset demo data
        </h2>
        <button
          type="button"
          onClick={() => {
            setBookings(seedBookings());
            setBlockedSlots([]);
            clearServiceOverride();
            requireFlash("Data demo dikembalikan seperti awal.");
          }}
          className="text-sm text-ink/50 underline underline-offset-4 hover:text-blush-deep"
        >
          Reset data demo
        </button>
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
      className="grid gap-3 sm:grid-cols-2"
    >
      <div>
        <label className="block text-xs text-ink/60" htmlFor="svc-nama">
          Nama
        </label>
        <input
          id="svc-nama"
          value={form.name ?? ""}
          onChange={(e) => onChange({ ...form, name: e.target.value })}
          className="mt-1 w-full rounded-xl border border-ink/15 bg-paper px-3 py-2 text-sm"
          required
        />
      </div>
      <div>
        <label className="block text-xs text-ink/60" htmlFor="svc-kat">
          Kategori
        </label>
        <select
          id="svc-kat"
          value={form.category}
          onChange={(e) => onChange({ ...form, category: e.target.value as ServiceCategory })}
          className="mt-1 w-full rounded-xl border border-ink/15 bg-paper px-3 py-2 text-sm"
        >
          {SERVICE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-xs text-ink/60" htmlFor="svc-harga">
          Harga (Rp)
        </label>
        <input
          id="svc-harga"
          type="number"
          min={0}
          step={5000}
          value={form.price ?? 0}
          onChange={(e) => onChange({ ...form, price: Number(e.target.value) })}
          className="mt-1 w-full rounded-xl border border-ink/15 bg-paper px-3 py-2 font-mono text-sm tabular-nums"
          required
        />
      </div>
      <div>
        <label className="block text-xs text-ink/60" htmlFor="svc-dur">
          Durasi (menit)
        </label>
        <input
          id="svc-dur"
          type="number"
          min={15}
          step={15}
          value={form.duration_minutes ?? 30}
          onChange={(e) => onChange({ ...form, duration_minutes: Number(e.target.value) })}
          className="mt-1 w-full rounded-xl border border-ink/15 bg-paper px-3 py-2 font-mono text-sm tabular-nums"
          required
        />
      </div>
      <div className="sm:col-span-2">
        <label className="block text-xs text-ink/60" htmlFor="svc-desc">
          Deskripsi
        </label>
        <input
          id="svc-desc"
          value={form.description ?? ""}
          onChange={(e) => onChange({ ...form, description: e.target.value })}
          className="mt-1 w-full rounded-xl border border-ink/15 bg-paper px-3 py-2 text-sm"
        />
      </div>
      <div className="flex items-end gap-3 sm:col-span-2">
        <div>
          <label className="block text-xs text-ink/60" htmlFor="svc-sw">
            Warna swatch
          </label>
          <input
            id="svc-sw"
            type="color"
            value={form.swatch ?? "#E8A598"}
            onChange={(e) => onChange({ ...form, swatch: e.target.value })}
            className="mt-1 size-9 cursor-pointer rounded-lg border border-ink/15 bg-paper p-1"
          />
        </div>
        <div className="ml-auto flex gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full border border-ink/15 px-4 py-2 text-sm hover:bg-cream"
          >
            Batal
          </button>
          <button
            type="submit"
            className="rounded-full bg-ink px-4 py-2 text-sm text-paper transition-colors duration-150 hover:bg-blush-deep"
          >
            Simpan
          </button>
        </div>
      </div>
    </form>
  );
}
