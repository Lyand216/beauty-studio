"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { AlertTriangle, CalendarCheck, Check, ChevronLeft, ChevronRight, Upload } from "lucide-react";
import { ARTISTS, SERVICES } from "@/lib/data";
import {
  DP_RATE,
  STUDIO,
  dateLabel,
  dateLong,
  rupiah,
  timeLabel,
  waLink,
} from "@/lib/format";
import {
  availabilityFor,
  freeArtistsAt,
  upcomingDates,
} from "@/lib/slots";
import {
  clearDraft,
  persistBooking,
  updateDraft,
  useBlockedSlots,
  useBookings,
  useDraft,
  useServiceOverride,
} from "@/lib/store";
import { useMounted } from "@/lib/hooks";
import type { Booking, BookingDraft } from "@/lib/types";
import { cn } from "@/lib/utils";
import { QRPlaceholder } from "./QRPlaceholder";

const STEPS = ["Layanan", "Stilis", "Jadwal", "Data Diri", "Konfirmasi"] as const;

export function BookingWizard() {
  const params = useSearchParams();

  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [refImage, setRefImage] = useState<string | null>(null);
  const [refName, setRefName] = useState<string>("");
  const [submitted, setSubmitted] = useState<Booking | null>(null);

  const bookings = useBookings();
  const blocked = useBlockedSlots();
  const storedDraft = useDraft();
  const servicesList = useServiceOverride() ?? SERVICES;
  const mounted = useMounted();

  /* Prefill layanan dari /katalog; draft tersimpan mengalahkan prefill */
  const prefillId = params.get("layanan");
  const serviceId =
    storedDraft.serviceId ??
    (prefillId && servicesList.some((s) => s.id === prefillId)
      ? prefillId
      : undefined);

  const draft: BookingDraft = storedDraft;

  function update(patch: BookingDraft) {
    updateDraft(patch);
  }

  const service = servicesList.find((s) => s.id === serviceId);
  const artist = ARTISTS.find((a) => a.id === draft.artistId);

  const dates = mounted ? upcomingDates(14) : [];
  const availability =
    draft.date && mounted ? availabilityFor(draft.date, bookings, blocked) : {};
  const slotOptions =
    draft.date && mounted
      ? Object.entries(availability).map(([time, info]) => {
          const freeForArtist =
            draft.artistId && draft.artistId !== "any"
              ? freeArtistsAt(draft.date!, time, bookings, blocked).includes(
                  draft.artistId!,
                )
              : info.free > 0;
          return { time, free: freeForArtist, freeCount: info.free };
        })
      : [];

  function validateStep(current: number): boolean {
    const e: Record<string, string> = {};
    if (current === 1 && !serviceId) e.service = "Pilih satu layanan untuk lanjut.";
    if (current === 2 && !draft.artistId)
      e.artist = "Pilih stilis atau Any Available Artist.";
    if (current === 3 && (!draft.date || !draft.time))
      e.slot = "Pilih tanggal dan jam yang tersedia.";
    if (current === 4) {
      if (!draft.name || draft.name.trim().length < 3)
        e.name = "Nama minimal 3 karakter.";
      const digits = (draft.phone ?? "").replace(/\D/g, "");
      if (!/^(08|62)\d{8,11}$/.test(digits))
        e.phone = "Format nomor WhatsApp: 08xxxxxxxxxx (10–13 digit).";
      if (!draft.email || !/^\S+@\S+\.\S+$/.test(draft.email))
        e.email = "Format email tidak valid.";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function setStepFocus(next: number) {
    setStep(next);
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function next() {
    if (!validateStep(step)) return;
    setStepFocus(Math.min(5, step + 1));
  }

  function back() {
    setErrors({});
    setStepFocus(Math.max(1, step - 1));
  }

  function confirmBooking() {
    if (!service || !draft.date || !draft.time) return;
    // Slot bisa berubah — validasi ulang saat konfirmasi
    const freeAt = freeArtistsAt(draft.date, draft.time, bookings, blocked);
    const resolvedArtistId =
      draft.artistId === "any" ? freeAt[0] : draft.artistId;

    if (!resolvedArtistId || !freeAt.includes(resolvedArtistId)) {
      setErrors({ slot: "Slot ini baru saja terisi. Pilih jam lain, ya." });
      setSubmitted(null);
      return;
    }

    const total = service.price;
    const booking = persistBooking({
      customer_name: draft.name ?? "",
      customer_phone: (draft.phone ?? "").replace(/\D/g, ""),
      customer_email: draft.email ?? "",
      service_id: service.id,
      artist_id: resolvedArtistId,
      booking_date: draft.date,
      booking_time: draft.time,
      custom_design_url: refName || undefined,
      status: "pending",
      total_price: total,
      dp_amount: Math.round(total * DP_RATE),
      notes: draft.notes || undefined,
    });
    setSubmitted(booking);
    clearDraft();
    setRefImage(null);
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  if (!mounted) {
    return (
      <div className="mt-4 h-40 animate-pulse rounded-2xl bg-cream/70" aria-hidden="true" />
    );
  }

  /* ---------- Tiket konfirmasi setelah submit ---------- */
  if (submitted) {
    const artistName =
      ARTISTS.find((a) => a.id === submitted.artist_id)?.name ?? "—";
    const waMessage = [
      `Halo ${STUDIO.name}! Saya booking online, tunggu konfirmasi, ya.`,
      "",
      `Kode Booking : ${submitted.booking_code}`,
      `Nama         : ${submitted.customer_name}`,
      `Layanan      : ${service?.name} (${service?.duration_minutes} menit)`,
      `Stilis       : ${artistName}`,
      `Jadwal       : ${dateLong(submitted.booking_date)} · ${timeLabel(submitted.booking_time)}`,
      `Total        : ${rupiah(submitted.total_price)}`,
      `DP (40%)     : ${rupiah(submitted.dp_amount)}`,
    ].join("\n");

    return (
      <div className="mt-8 max-w-xl">
        <div className="rounded-3xl border border-ink/10 bg-white">
          <div className="rounded-t-3xl bg-cream px-6 py-5">
            <div className="flex items-center gap-2">
              <CalendarCheck size={18} className="text-blush-deep" aria-hidden="true" />
              <p className="text-sm font-semibold">
                Booking dibuat — status menunggu konfirmasi
              </p>
            </div>
            <p className="mt-1 text-pretty text-xs text-ink/60">
              Studio akan konfirmasi slot via WhatsApp dalam beberapa jam kerja.
            </p>
          </div>
          <div className="grid gap-6 border-b border-dashed border-ink/20 px-6 py-6 sm:grid-cols-2">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-ink/50">Kode</dt>
                <dd className="text-base font-medium font-mono">{submitted.booking_code}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink/50">Layanan</dt>
                <dd className="text-right">{service?.name}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink/50">Stilis</dt>
                <dd className="text-right">{artistName}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink/50">Jadwal</dt>
                <dd className="text-right">
                  {dateLabel(submitted.booking_date)} ·{" "}
                  <span className="font-mono">{timeLabel(submitted.booking_time)}</span>
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink/50">Total</dt>
                <dd className="font-mono tabular-nums">{rupiah(submitted.total_price)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-camel">DP (40%)</dt>
                <dd className="font-medium font-mono tabular-nums text-camel">
                  {rupiah(submitted.dp_amount)}
                </dd>
              </div>
            </dl>
            <div className="flex flex-col items-center justify-center gap-2">
              <QRPlaceholder code={submitted.booking_code} />
              <p className="text-center font-mono text-[11px] text-ink/50">
                QRIS demo · scan dengan aplikasi apa pun
              </p>
            </div>
          </div>
          <div className="px-6 py-5">
            <p className="text-pretty text-xs text-ink/60">
              Transfer sesuai nominal DP ke BCA 1234567890 a.n. Beauty Studio,
              atau scan QRIS di atas. Kirim bukti transfer lewat tombol di bawah.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a
                href={waLink(STUDIO.phoneIntl, waMessage)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm text-paper transition-colors duration-150 hover:bg-blush-deep"
              >
                Konfirmasi via WhatsApp
              </a>
              <Link
                href={`/status?kode=${submitted.booking_code}`}
                className="inline-flex items-center rounded-full border border-ink/15 px-5 py-3 text-sm transition-colors duration-150 hover:bg-cream"
              >
                Cek status
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ---------- Wizard ---------- */
  return (
    <div className="mt-6 max-w-3xl">
      {/* Stepper */}
      <ol className="flex flex-wrap gap-x-1.5 gap-y-2" aria-label="Langkah booking">
        {STEPS.map((label, i) => {
          const n = i + 1;
          const state = n === step ? "current" : n < step ? "done" : "todo";
          return (
            <li key={label} className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={n >= step}
                onClick={() => {
                  setErrors({});
                  setStepFocus(n);
                }}
                aria-current={state === "current" ? "step" : undefined}
                className={cn(
                  "flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[11px] transition-colors duration-150",
                  state === "current" && "bg-ink text-paper",
                  state === "done" && "cursor-pointer bg-blush/20 text-blush-deep",
                  state === "todo" && "text-ink/40",
                )}
              >
                {n < step ? <Check size={12} aria-hidden="true" /> : n}
                <span className="hidden sm:inline">{label}</span>
              </button>
              {n < STEPS.length && (
                <span aria-hidden="true" className="text-ink/20">
                  ·
                </span>
              )}
            </li>
          );
        })}
      </ol>

      <div
        key={step}
        className="animate-in fade-in slide-in-from-bottom-2 duration-200 ease-out"
      >
        {/* ---- Langkah 1: Layanan ---- */}
        {step === 1 && (
          <section aria-labelledby="step-service" className="mt-6">
            <h2 id="step-service" className="text-balance font-display text-2xl">
              Pilih layanan
            </h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {servicesList.map((svc) => (
                <li key={svc.id}>
                  <button
                    type="button"
                    onClick={() => update({ serviceId: svc.id })}
                    aria-pressed={serviceId === svc.id}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-2xl border bg-white p-4 text-left transition-colors duration-150",
                      serviceId === svc.id
                        ? "border-blush ring-1 ring-blush"
                        : "border-ink/10 hover:border-ink/30",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className="nail-tip relative block h-16 w-9 shrink-0"
                      style={{ backgroundColor: svc.swatch }}
                    >
                      <span className="absolute bottom-2 left-1.5 top-2 w-1 rounded-full bg-white/40" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">
                        {svc.name}
                      </span>
                      <span className="block font-mono text-[11px] text-ink/50">
                        {svc.category} · ±{svc.duration_minutes} mnt
                      </span>
                      <span className="mt-0.5 block font-mono text-xs tabular-nums">
                        {rupiah(svc.price)}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* ---- Langkah 2: Stilis ---- */}
        {step === 2 && (
          <section aria-labelledby="step-artist" className="mt-6">
            <h2 id="step-artist" className="text-balance font-display text-2xl">
              Pilih stilis
            </h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              <li>
                <button
                  type="button"
                  onClick={() => update({ artistId: "any" })}
                  aria-pressed={draft.artistId === "any"}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-2xl border bg-white p-4 text-left transition-colors duration-150",
                    draft.artistId === "any"
                      ? "border-blush ring-1 ring-blush"
                      : "border-ink/10 hover:border-ink/30",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="flex size-11 shrink-0 items-center justify-center rounded-full bg-cream font-display text-lg"
                  >
                    ✳
                  </span>
                  <span>
                    <span className="block text-sm font-semibold">
                      Any Available Artist
                    </span>
                    <span className="block text-pretty text-xs text-ink/60">
                      Jam lebih banyak tersedia — studio pilih stilis kosong slotnya.
                    </span>
                  </span>
                </button>
              </li>
              {ARTISTS.filter((a) => a.is_active).map((a) => (
                <li key={a.id}>
                  <button
                    type="button"
                    onClick={() => update({ artistId: a.id })}
                    aria-pressed={draft.artistId === a.id}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-2xl border bg-white p-4 text-left transition-colors duration-150",
                      draft.artistId === a.id
                        ? "border-blush ring-1 ring-blush"
                        : "border-ink/10 hover:border-ink/30",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className="flex size-11 shrink-0 items-center justify-center rounded-full bg-blush/25 font-display text-base"
                    >
                      {a.name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
                    </span>
                    <span>
                      <span className="block text-sm font-semibold">{a.name}</span>
                      <span className="block line-clamp-2 text-pretty text-xs text-ink/60">
                        {a.bio}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* ---- Langkah 3: Tanggal & jam ---- */}
        {step === 3 && (
          <section aria-labelledby="step-slot" className="mt-6">
            <h2 id="step-slot" className="text-balance font-display text-2xl">
              Pilih jadwal
            </h2>

            <fieldset className="mt-4">
              <legend className="sr-only">Tanggal</legend>
              <div className="flex gap-2 overflow-x-auto pb-2">
                {dates.map((iso) => {
                  const selected = draft.date === iso;
                  return (
                    <button
                      key={iso}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => update({ date: iso, time: undefined })}
                      className={cn(
                        "shrink-0 rounded-xl border px-3 py-2 text-center transition-colors duration-150",
                        selected
                          ? "border-ink bg-ink text-paper"
                          : "border-ink/15 bg-white hover:bg-cream",
                      )}
                    >
                      <span className="block font-mono text-[11px]">
                        {dateLabel(iso)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {draft.date && (
              <fieldset className="mt-4">
                <legend className="font-mono text-xs text-ink/60">
                  JAM TERSEDIA — {dateLong(draft.date)}
                  {draft.artistId === "any"
                    ? " · semua stilis"
                    : artist
                      ? ` · ${artist.name}`
                      : ""}
                </legend>
                <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {slotOptions.map(({ time, free, freeCount }) => (
                    <button
                      key={time}
                      type="button"
                      disabled={!free}
                      aria-pressed={draft.time === time}
                      onClick={() => update({ time })}
                      className={cn(
                        "rounded-xl border px-2 py-2.5 font-mono text-sm transition-colors duration-150",
                        !free && "border-transparent bg-ink/5 text-ink/30",
                        free &&
                          draft.time !== time &&
                          "border-ink/15 bg-white hover:border-ink/40 hover:bg-cream",
                        free && draft.time === time && "border-ink bg-ink text-paper",
                      )}
                      title={free ? `${freeCount} stilis bebas` : "Tidak tersedia"}
                    >
                      {timeLabel(time)}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}
          </section>
        )}

        {/* ---- Langkah 4: Data diri & referensi ---- */}
        {step === 4 && (
          <section aria-labelledby="step-data" className="mt-6">
            <h2 id="step-data" className="text-balance font-display text-2xl">
              Data diri & referensi
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="nama" className="block text-sm font-medium">
                  Nama lengkap
                </label>
                <input
                  id="nama"
                  autoComplete="name"
                  className="mt-1 w-full rounded-xl border border-ink/15 bg-white px-3 py-2.5 text-sm"
                  value={draft.name ?? ""}
                  onChange={(e) => update({ name: e.target.value })}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? "err-nama" : undefined}
                />
                {errors.name && (
                  <p id="err-nama" role="alert" className="mt-1 text-xs font-medium">
                    {errors.name}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="wa" className="block text-sm font-medium">
                  Nomor WhatsApp
                </label>
                <input
                  id="wa"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="08xxxxxxxxxx"
                  className="mt-1 w-full rounded-xl border border-ink/15 bg-white px-3 py-2.5 text-sm"
                  value={draft.phone ?? ""}
                  onChange={(e) => update({ phone: e.target.value })}
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={errors.phone ? "err-wa" : undefined}
                />
                {errors.phone && (
                  <p id="err-wa" role="alert" className="mt-1 text-xs font-medium">
                    {errors.phone}
                  </p>
                )}
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="email" className="block text-sm font-medium">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  className="mt-1 w-full rounded-xl border border-ink/15 bg-white px-3 py-2.5 text-sm"
                  value={draft.email ?? ""}
                  onChange={(e) => update({ email: e.target.value })}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? "err-email" : undefined}
                />
                {errors.email && (
                  <p id="err-email" role="alert" className="mt-1 text-xs font-medium">
                    {errors.email}
                  </p>
                )}
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="ref" className="block text-sm font-medium">
                  Foto referensi desain{" "}
                  <span className="font-normal text-ink/50">(opsional)</span>
                </label>
                <label
                  htmlFor="ref"
                  className="mt-1 flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-ink/25 bg-white px-4 py-3 text-sm text-ink/70 hover:border-blush"
                >
                  <Upload size={16} aria-hidden="true" />
                  {refName ? refName : "Pilih gambar (jpg/png, maks 3 MB)"}
                </label>
                <input
                  id="ref"
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    setErrors((er) => ({ ...er, file: "" }));
                    if (!file) return;
                    if (file.size > 3 * 1024 * 1024) {
                      setErrors((er) => ({
                        ...er,
                        file: "Ukuran gambar melebihi 3 MB.",
                      }));
                      return;
                    }
                    setRefName(file.name);
                    setRefImage(URL.createObjectURL(file)); // preview hanya selama sesi ini
                  }}
                />
                {refImage && (
                  <div className="mt-2 flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={refImage}
                      alt={`Pratinjau referensi ${refName}`}
                      className="size-20 rounded-xl object-cover"
                    />
                    <p className="text-xs text-ink/50">
                      Pratinjau hanya tersedia di sesi ini; beri keterangan di
                      catatan bila perlu.
                    </p>
                  </div>
                )}
                {errors.file && (
                  <p role="alert" className="mt-1 text-xs font-medium">
                    {errors.file}
                  </p>
                )}
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="catatan" className="block text-sm font-medium">
                  Catatan khusus{" "}
                  <span className="font-normal text-ink/50">
                    (alergi, kuku sensitif, dll.)
                  </span>
                </label>
                <textarea
                  id="catatan"
                  rows={3}
                  className="mt-1 w-full resize-y rounded-xl border border-ink/15 bg-white px-3 py-2.5 text-sm"
                  value={draft.notes ?? ""}
                  onChange={(e) => update({ notes: e.target.value })}
                />
              </div>
            </div>
          </section>
        )}

        {/* ---- Langkah 5: Ringkasan & DP ---- */}
        {step === 5 && service && (
          <section aria-labelledby="step-konfirmasi" className="mt-6">
            <h2 id="step-konfirmasi" className="text-balance font-display text-2xl">
              Ringkasan booking
            </h2>
            <div className="mt-4 rounded-2xl border border-ink/10 bg-white p-5">
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-ink/50">Layanan</dt>
                  <dd className="text-right">
                    {service.name}
                    <span className="block font-mono text-[11px] text-ink/50">
                      ±{service.duration_minutes} mnt
                    </span>
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink/50">Stilis</dt>
                  <dd className="text-right">
                    {draft.artistId === "any" ? "Any Available Artist" : artist?.name}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink/50">Jadwal</dt>
                  <dd className="text-right">
                    {dateLong(draft.date!)} ·{" "}
                    <span className="font-mono">{timeLabel(draft.time!)}</span>
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink/50">Referensi</dt>
                  <dd className="text-right text-xs">{refName || "—"}</dd>
                </div>
                <div className="flex justify-between gap-4 border-t border-ink/10 pt-3">
                  <dt>Total</dt>
                  <dd className="font-mono tabular-nums">{rupiah(service.price)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-camel">DP saat booking (40%)</dt>
                  <dd className="text-right">
                    <span className="font-medium font-mono tabular-nums text-camel">
                      {rupiah(Math.round(service.price * DP_RATE))}
                    </span>
                    <span className="block font-mono text-[11px] text-ink/50">
                      sisa di studio (
                      {rupiah(service.price - Math.round(service.price * DP_RATE))})
                    </span>
                  </dd>
                </div>
              </dl>
            </div>
            {errors.slot && (
              <p
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-xl bg-camel/15 p-3 text-xs"
              >
                <AlertTriangle
                  size={14}
                  className="mt-0.5 shrink-0 text-camel"
                  aria-hidden="true"
                />
                {errors.slot}
              </p>
            )}
          </section>
        )}
      </div>

      {/* Nav bawah wizard */}
      <div className="mt-6 flex items-center justify-between gap-3 border-t border-ink/10 pt-4">
        <button
          type="button"
          onClick={back}
          disabled={step === 1}
          className="inline-flex items-center gap-1 rounded-full border border-ink/15 px-4 py-2.5 text-sm disabled:opacity-40"
        >
          <ChevronLeft size={16} aria-hidden="true" />
          Kembali
        </button>
        {step < 5 ? (
          <button
            type="button"
            onClick={next}
            className="inline-flex items-center gap-1 rounded-full bg-ink px-5 py-2.5 text-sm text-paper transition-colors duration-150 hover:bg-blush-deep"
          >
            Lanjut
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={confirmBooking}
            className="rounded-full bg-ink px-5 py-2.5 text-sm text-paper transition-colors duration-150 hover:bg-blush-deep"
          >
            Buat Booking & Bayar DP
          </button>
        )}
      </div>
    </div>
  );
}
