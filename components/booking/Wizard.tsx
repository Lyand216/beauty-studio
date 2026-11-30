"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CalendarCheck,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Loader2,
  RefreshCw,
  Sparkles,
  Upload,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { SILK_EASE } from "@/components/MotionPrimitives";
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
  updateBookingStatus,
  updateDraft,
  useBlockedSlots,
  useBookings,
  useDraft,
  useServiceOverride,
} from "@/lib/store";
import { useMounted } from "@/lib/hooks";
import { uploadDesignReference } from "@/lib/storage";
import type { Booking, BookingDraft } from "@/lib/types";
import { cn } from "@/lib/utils";
import { QRPlaceholder } from "./QRPlaceholder";

const STEPS = ["Layanan", "Stilis", "Jadwal", "Data Diri", "Konfirmasi"] as const;

declare global {
  interface Window {
    snap?: {
      pay: (
        token: string,
        callbacks?: {
          onSuccess?: () => void;
          onPending?: () => void;
          onError?: () => void;
          onClose?: () => void;
        },
      ) => void;
    };
  }
}

export function BookingWizard() {
  const params = useSearchParams();

  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [refFile, setRefFile] = useState<File | null>(null);
  const [refImage, setRefImage] = useState<string | null>(null);
  const [refName, setRefName] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<Booking | null>(null);
  const [payLoading, setPayLoading] = useState(false);
  const [payError, setPayError] = useState("");
  const [snapRedirectUrl, setSnapRedirectUrl] = useState<string | null>(null);
  const [checkingPay, setCheckingPay] = useState(false);

  const midtransClientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY;
  const isMidtransProd = process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === "true";

  useEffect(() => {
    if (!midtransClientKey || typeof document === "undefined") return;
    const scriptId = "midtrans-snap-js";
    if (document.getElementById(scriptId)) return;
    const script = document.createElement("script");
    script.id = scriptId;
    script.src = isMidtransProd
      ? "https://app.midtrans.com/snap/snap.js"
      : "https://app.sandbox.midtrans.com/snap/snap.js";
    script.setAttribute("data-client-key", midtransClientKey);
    script.async = true;
    document.body.appendChild(script);
  }, [midtransClientKey, isMidtransProd]);

  const bookings = useBookings();
  const blocked = useBlockedSlots();
  const storedDraft = useDraft();
  const servicesList = useServiceOverride() ?? SERVICES;
  const mounted = useMounted();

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
    draft.date && mounted
      ? availabilityFor(draft.date, bookings, blocked, servicesList)
      : {};
  const slotOptions =
    draft.date && mounted
      ? Object.entries(availability).map(([time, info]) => {
          const freeForArtist =
            draft.artistId && draft.artistId !== "any"
              ? freeArtistsAt(
                  draft.date!,
                  time,
                  bookings,
                  blocked,
                  servicesList,
                ).includes(draft.artistId!)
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
    setDirection(next >= step ? 1 : -1);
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

  async function confirmBooking() {
    if (!service || !draft.date || !draft.time || submitting) return;
    const freeAt = freeArtistsAt(
      draft.date,
      draft.time,
      bookings,
      blocked,
      servicesList,
    );
    const resolvedArtistId =
      draft.artistId === "any" ? freeAt[0] : draft.artistId;

    if (!resolvedArtistId || !freeAt.includes(resolvedArtistId)) {
      setErrors({ slot: "Slot ini baru saja terisi. Pilih jam lain, ya." });
      setSubmitted(null);
      return;
    }

    setSubmitting(true);
    try {
      let uploadedDesignUrl: string | undefined = refName || undefined;
      if (refFile) {
        uploadedDesignUrl = await uploadDesignReference(refFile);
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
        custom_design_url: uploadedDesignUrl,
        status: "pending",
        total_price: total,
        dp_amount: Math.round(total * DP_RATE),
        notes: draft.notes || undefined,
      });
      setSubmitted(booking);
      clearDraft();
      setRefFile(null);
      setRefImage(null);
      window.scrollTo({ top: 0, behavior: "auto" });
    } finally {
      setSubmitting(false);
    }
  }

  async function verifyMidtransStatus(booking: Booking) {
    setCheckingPay(true);
    setPayError("");
    try {
      const res = await fetch(
        `/api/payment/status?orderId=${encodeURIComponent(booking.booking_code)}&bookingId=${encodeURIComponent(booking.id)}`,
      );
      const data = (await res.json()) as {
        booking_status?: Booking["status"];
        error?: string;
      };
      if (data.booking_status && data.booking_status !== booking.status) {
        updateBookingStatus(booking.id, data.booking_status);
        setSubmitted({ ...booking, status: data.booking_status });
      }
    } catch {
      setPayError("Gagal mengecek status pembayaran Midtrans.");
    } finally {
      setCheckingPay(false);
    }
  }

  async function payWithMidtrans(booking: Booking) {
    setPayLoading(true);
    setPayError("");
    try {
      const res = await fetch("/api/payment/midtrans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: booking.booking_code,
          grossAmount: booking.dp_amount,
          serviceName: service?.name ?? "Nail Art Booking",
          customerName: booking.customer_name,
          customerEmail: booking.customer_email,
          customerPhone: booking.customer_phone,
        }),
      });
      const data = (await res.json()) as {
        token?: string;
        redirect_url?: string;
        error?: string;
      };
      if (!res.ok || !data.token) {
        setPayError(data.error || "Gagal memulai pembayaran Midtrans.");
        return;
      }

      if (data.redirect_url) {
        setSnapRedirectUrl(data.redirect_url);
      }

      if (window.snap && midtransClientKey) {
        window.snap.pay(data.token, {
          onSuccess: () => {
            void verifyMidtransStatus(booking);
          },
          onPending: () => {
            void verifyMidtransStatus(booking);
          },
          onError: () => {
            setPayError("Pembayaran gagal atau dibatalkan.");
          },
        });
      } else if (data.redirect_url) {
        window.open(data.redirect_url, "_blank", "noopener,noreferrer");
      }
    } catch {
      setPayError("Tidak dapat menghubungi server pembayaran.");
    } finally {
      setPayLoading(false);
    }
  }

  if (!mounted) {
    return (
      <div className="mt-8 h-48 animate-pulse rounded-2xl bg-mist" aria-hidden="true" />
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
      <div className="mt-8 max-w-2xl">
        <div className="overflow-hidden rounded-3xl border border-line bg-surface shadow-sm">
          <div className="border-b border-line bg-mist/70 px-6 py-5">
            <div className="flex items-center gap-2.5">
              {submitted.status === "confirmed" ? (
                <CheckCircle2 size={18} className="text-cobalt" aria-hidden="true" />
              ) : (
                <CalendarCheck size={18} className="text-cobalt" aria-hidden="true" />
              )}
              <p className="font-display text-base font-semibold text-navy">
                {submitted.status === "confirmed"
                  ? "Pembayaran DP diterima — booking terkonfirmasi!"
                  : "Booking dibuat — silakan selesaikan pembayaran DP"}
              </p>
            </div>
            <p className="mt-1 text-pretty text-xs text-navy/65">
              {submitted.status === "confirmed"
                ? "Slot kamu sudah terkunci otomatis di sistem studio."
                : "Bayar DP 40% via Midtrans (QRIS, GoPay, ShopeePay, Virtual Account) untuk konfirmasi instan."}
            </p>
          </div>
          <div className="grid gap-6 border-b border-dashed border-line px-6 py-6 sm:grid-cols-2">
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-navy/55">Kode</dt>
                <dd className="font-mono text-base font-semibold text-cobalt">
                  {submitted.booking_code}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-navy/55">Layanan</dt>
                <dd className="text-right font-medium text-navy">{service?.name}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-navy/55">Stilis</dt>
                <dd className="text-right text-navy">{artistName}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-navy/55">Jadwal</dt>
                <dd className="text-right text-navy">
                  {dateLabel(submitted.booking_date)} ·{" "}
                  <span className="font-mono">{timeLabel(submitted.booking_time)}</span>
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-navy/55">Total</dt>
                <dd className="font-mono tabular-nums text-navy">
                  {rupiah(submitted.total_price)}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="font-medium text-plum">DP (40%)</dt>
                <dd className="font-mono font-semibold tabular-nums text-plum">
                  {rupiah(submitted.dp_amount)}
                </dd>
              </div>
            </dl>
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl bg-porcelain p-5 text-center">
              {midtransClientKey ? (
                submitted.status === "confirmed" ? (
                  <>
                    <span className="flex size-12 items-center justify-center rounded-full bg-cobalt/15 text-cobalt">
                      <CheckCircle2 size={24} aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-display text-sm font-semibold text-navy">
                        DP Lunas & Terverifikasi
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-navy/60">
                        {rupiah(submitted.dp_amount)} via Midtrans
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-cobalt">
                      Pembayaran Instan · Midtrans
                    </p>
                    <p className="font-mono text-2xl font-semibold tabular-nums text-navy">
                      {rupiah(submitted.dp_amount)}
                    </p>
                    <p className="text-xs text-navy/60">
                      QRIS · GoPay · ShopeePay · Virtual Account
                    </p>
                    <button
                      type="button"
                      disabled={payLoading}
                      onClick={() => void payWithMidtrans(submitted)}
                      className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-full bg-cobalt px-5 py-2.5 text-sm font-semibold text-surface transition-colors hover:bg-cobalt-deep disabled:opacity-60"
                    >
                      {payLoading ? (
                        <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                      ) : (
                        <CreditCard size={15} aria-hidden="true" />
                      )}
                      {payLoading ? "Membuka Midtrans..." : "Bayar DP Sekarang"}
                    </button>
                  </>
                )
              ) : (
                <>
                  <QRPlaceholder code={submitted.booking_code} />
                  <p className="text-center font-mono text-[11px] text-navy/55">
                    QRIS demo · scan dengan aplikasi apa pun
                  </p>
                </>
              )}
            </div>
          </div>
          <div className="px-6 py-5">
            <p className="text-pretty text-xs leading-relaxed text-navy/65">
              Klik <strong>Bayar DP via Midtrans</strong> untuk membayar
              otomatis dengan QRIS / GoPay / Virtual Account, atau konfirmasi
              manual via WhatsApp.
            </p>

            {payError && (
              <p
                role="alert"
                className="mt-3 rounded-xl bg-plum-soft px-3.5 py-2.5 text-xs font-medium text-plum"
              >
                {payError}
              </p>
            )}

            <div className="mt-4 flex flex-wrap gap-3">
              {!midtransClientKey && submitted.status !== "confirmed" && (
                <button
                  type="button"
                  disabled={payLoading}
                  onClick={() => void payWithMidtrans(submitted)}
                  className="inline-flex items-center gap-2 rounded-full bg-cobalt px-5 py-3 text-sm font-semibold text-surface transition-colors hover:bg-cobalt-deep disabled:opacity-60"
                >
                  {payLoading ? (
                    <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <CreditCard size={16} aria-hidden="true" />
                  )}
                  {payLoading ? "Menyiapkan Midtrans..." : "Bayar DP via Midtrans"}
                </button>
              )}

              {snapRedirectUrl && submitted.status !== "confirmed" && (
                <button
                  type="button"
                  disabled={checkingPay}
                  onClick={() => void verifyMidtransStatus(submitted)}
                  className="inline-flex items-center gap-2 rounded-full border border-cobalt/30 bg-mist px-5 py-3 text-sm font-medium text-cobalt transition-colors hover:bg-cobalt/15 disabled:opacity-60"
                >
                  <RefreshCw
                    size={15}
                    className={checkingPay ? "animate-spin" : ""}
                    aria-hidden="true"
                  />
                  {checkingPay ? "Mengecek..." : "Cek Status Pembayaran"}
                </button>
              )}

              <a
                href={waLink(STUDIO.phoneIntl, waMessage)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-5 py-3 text-sm font-medium text-navy transition-colors hover:bg-mist"
              >
                Konfirmasi via WhatsApp
              </a>
              <Link
                href={`/status?kode=${submitted.booking_code}`}
                className="inline-flex items-center rounded-full border border-line bg-surface px-5 py-3 text-sm font-medium text-navy transition-colors hover:bg-mist"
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
    <div className="mt-8 w-full">
      {/* Stepper */}
      <ol className="flex flex-wrap items-center gap-2" aria-label="Langkah booking">
        {STEPS.map((label, i) => {
          const n = i + 1;
          const state = n === step ? "current" : n < step ? "done" : "todo";
          return (
            <li key={label} className="flex items-center gap-2">
              <button
                type="button"
                disabled={n >= step}
                onClick={() => {
                  setErrors({});
                  setStepFocus(n);
                }}
                aria-current={state === "current" ? "step" : undefined}
                className={cn(
                  "flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors duration-150",
                  state === "current" && "border-cobalt bg-cobalt text-surface",
                  state === "done" &&
                    "cursor-pointer border-cobalt/25 bg-mist text-cobalt hover:bg-cobalt/15",
                  state === "todo" && "border-line bg-surface text-navy/45",
                )}
              >
                {n < step ? <Check size={12} aria-hidden="true" /> : n}
                <span className="hidden sm:inline">{label}</span>
              </button>
            </li>
          );
        })}
      </ol>

      {/* Progress rail (compositor-only scaleX) */}
      <div className="mt-4 h-1 w-full overflow-hidden rounded-full bg-mist" aria-hidden="true">
        <motion.div
          className="h-full origin-left rounded-full bg-cobalt"
          initial={false}
          animate={{ scaleX: step / STEPS.length }}
          transition={{ duration: 0.35, ease: SILK_EASE }}
        />
      </div>

      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[1fr_360px]">
      <div className="overflow-hidden rounded-3xl border border-line bg-surface p-6 sm:p-8">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={step}
            initial={{ opacity: 0, x: direction * 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -20 }}
            transition={{ duration: 0.24, ease: SILK_EASE }}
          >
        {/* ---- Langkah 1: Layanan ---- */}
        {step === 1 && (
          <section aria-labelledby="step-service">
            <h2 id="step-service" className="font-display text-2xl font-semibold text-navy">
              Pilih layanan
            </h2>
            {errors.service && (
              <p role="alert" className="mt-2 text-xs font-medium text-plum">
                {errors.service}
              </p>
            )}
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              {servicesList.map((svc) => {
                const active = serviceId === svc.id;
                return (
                  <li key={svc.id}>
                    <button
                      type="button"
                      onClick={() => update({ serviceId: svc.id })}
                      aria-pressed={active}
                      className={cn(
                        "flex w-full items-center gap-3.5 rounded-2xl border p-3 text-left transition-all duration-150",
                        active
                          ? "border-cobalt bg-mist/60 ring-1 ring-cobalt"
                          : "border-line bg-surface hover:border-navy/30 hover:bg-porcelain",
                      )}
                    >
                      <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-mist">
                        <Image
                          src={svc.image_url ?? "/images/cat-gel-polish.jpg"}
                          alt={svc.name}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      </div>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span
                            aria-hidden="true"
                            className="lacquer-dot size-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: svc.swatch }}
                          />
                          <span className="truncate font-display text-sm font-semibold text-navy">
                            {svc.name}
                          </span>
                        </span>
                        <span className="mt-0.5 block font-mono text-[11px] text-navy/55">
                          {svc.category} · ±{svc.duration_minutes} mnt
                        </span>
                        <span className="mt-1 block font-mono text-xs font-semibold tabular-nums text-navy">
                          {rupiah(svc.price)}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* ---- Langkah 2: Stilis ---- */}
        {step === 2 && (
          <section aria-labelledby="step-artist">
            <h2 id="step-artist" className="font-display text-2xl font-semibold text-navy">
              Pilih stilis
            </h2>
            {errors.artist && (
              <p role="alert" className="mt-2 text-xs font-medium text-plum">
                {errors.artist}
              </p>
            )}
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              <li>
                <button
                  type="button"
                  onClick={() => update({ artistId: "any" })}
                  aria-pressed={draft.artistId === "any"}
                  className={cn(
                    "flex h-full w-full items-start gap-3.5 rounded-2xl border p-4 text-left transition-all duration-150",
                    draft.artistId === "any"
                      ? "border-cobalt bg-mist/60 ring-1 ring-cobalt"
                      : "border-line bg-surface hover:border-navy/30 hover:bg-porcelain",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="flex size-14 shrink-0 items-center justify-center rounded-full bg-mist text-cobalt"
                  >
                    <Sparkles size={20} />
                  </span>
                  <span>
                    <span className="block font-display text-sm font-semibold text-navy">
                      Any Available Artist
                    </span>
                    <span className="mt-1 block text-pretty text-xs leading-relaxed text-navy/65">
                      Jam lebih banyak tersedia — studio otomatis pilihkan stilis
                      yang kosong slotnya.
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
                      "flex h-full w-full items-start gap-3.5 rounded-2xl border p-4 text-left transition-all duration-150",
                      draft.artistId === a.id
                        ? "border-cobalt bg-mist/60 ring-1 ring-cobalt"
                        : "border-line bg-surface hover:border-navy/30 hover:bg-porcelain",
                    )}
                  >
                    <div className="relative size-14 shrink-0 overflow-hidden rounded-full border border-line bg-mist">
                      <Image
                        src={a.avatar_url || "/images/artist-larissa.jpg"}
                        alt={a.name}
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    </div>
                    <span>
                      <span className="block font-display text-sm font-semibold text-navy">
                        {a.name}
                      </span>
                      <span className="mt-1 block line-clamp-2 text-pretty text-xs leading-relaxed text-navy/65">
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
          <section aria-labelledby="step-slot">
            <h2 id="step-slot" className="font-display text-2xl font-semibold text-navy">
              Pilih jadwal
            </h2>
            {errors.slot && (
              <p role="alert" className="mt-2 text-xs font-medium text-plum">
                {errors.slot}
              </p>
            )}

            <fieldset className="mt-5">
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
                        "shrink-0 rounded-xl border px-3.5 py-2.5 text-center transition-colors duration-150",
                        selected
                          ? "border-cobalt bg-cobalt text-surface"
                          : "border-line bg-porcelain text-navy hover:bg-mist",
                      )}
                    >
                      <span className="block font-mono text-xs font-medium">
                        {dateLabel(iso)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {draft.date && (
              <fieldset className="mt-5">
                <legend className="font-mono text-xs uppercase tracking-wider text-navy/60">
                  Jam tersedia — {dateLong(draft.date)}
                  {draft.artistId === "any"
                    ? " · semua stilis"
                    : artist
                      ? ` · ${artist.name}`
                      : ""}
                </legend>
                <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-5">
                  {slotOptions.map(({ time, free, freeCount }) => (
                    <button
                      key={time}
                      type="button"
                      disabled={!free}
                      aria-pressed={draft.time === time}
                      onClick={() => update({ time })}
                      className={cn(
                        "rounded-xl border px-2 py-2.5 font-mono text-sm font-medium transition-colors duration-150",
                        !free && "border-transparent bg-porcelain text-navy/25 line-through",
                        free &&
                          draft.time !== time &&
                          "border-line bg-surface text-navy hover:border-cobalt hover:bg-mist/60",
                        free &&
                          draft.time === time &&
                          "border-cobalt bg-cobalt text-surface",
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
          <section aria-labelledby="step-data">
            <h2 id="step-data" className="font-display text-2xl font-semibold text-navy">
              Data diri & referensi
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="nama" className="block text-sm font-medium text-navy">
                  Nama lengkap
                </label>
                <input
                  id="nama"
                  autoComplete="name"
                  className="mt-1.5 w-full rounded-xl border border-line bg-porcelain px-3.5 py-2.5 text-sm text-navy focus:border-cobalt focus:bg-surface"
                  value={draft.name ?? ""}
                  onChange={(e) => update({ name: e.target.value })}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? "err-nama" : undefined}
                />
                {errors.name && (
                  <p id="err-nama" role="alert" className="mt-1 text-xs font-medium text-plum">
                    {errors.name}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="wa" className="block text-sm font-medium text-navy">
                  Nomor WhatsApp
                </label>
                <input
                  id="wa"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="08xxxxxxxxxx"
                  className="mt-1.5 w-full rounded-xl border border-line bg-porcelain px-3.5 py-2.5 text-sm text-navy focus:border-cobalt focus:bg-surface"
                  value={draft.phone ?? ""}
                  onChange={(e) => update({ phone: e.target.value })}
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={errors.phone ? "err-wa" : undefined}
                />
                {errors.phone && (
                  <p id="err-wa" role="alert" className="mt-1 text-xs font-medium text-plum">
                    {errors.phone}
                  </p>
                )}
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="email" className="block text-sm font-medium text-navy">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  className="mt-1.5 w-full rounded-xl border border-line bg-porcelain px-3.5 py-2.5 text-sm text-navy focus:border-cobalt focus:bg-surface"
                  value={draft.email ?? ""}
                  onChange={(e) => update({ email: e.target.value })}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? "err-email" : undefined}
                />
                {errors.email && (
                  <p id="err-email" role="alert" className="mt-1 text-xs font-medium text-plum">
                    {errors.email}
                  </p>
                )}
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="ref" className="block text-sm font-medium text-navy">
                  Foto referensi desain{" "}
                  <span className="font-normal text-navy/50">(opsional)</span>
                </label>
                <label
                  htmlFor="ref"
                  className="mt-1.5 flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-line bg-porcelain px-4 py-3.5 text-sm text-navy/70 transition-colors hover:border-cobalt hover:bg-mist/50"
                >
                  <Upload size={16} className="text-cobalt" aria-hidden="true" />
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
                    setRefFile(file);
                    setRefName(file.name);
                    setRefImage(URL.createObjectURL(file));
                  }}
                />
                {refImage && (
                  <div className="mt-3 flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={refImage}
                      alt={`Pratinjau referensi ${refName}`}
                      className="size-20 rounded-xl border border-line object-cover"
                    />
                    <p className="text-xs text-navy/55">
                      Foto referensi akan otomatis diunggah ke studio saat kamu
                      mengonfirmasi booking.
                    </p>
                  </div>
                )}
                {errors.file && (
                  <p role="alert" className="mt-1 text-xs font-medium text-plum">
                    {errors.file}
                  </p>
                )}
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="catatan" className="block text-sm font-medium text-navy">
                  Catatan khusus{" "}
                  <span className="font-normal text-navy/50">
                    (alergi, kuku sensitif, dll.)
                  </span>
                </label>
                <textarea
                  id="catatan"
                  rows={3}
                  className="mt-1.5 w-full resize-y rounded-xl border border-line bg-porcelain px-3.5 py-2.5 text-sm text-navy focus:border-cobalt focus:bg-surface"
                  value={draft.notes ?? ""}
                  onChange={(e) => update({ notes: e.target.value })}
                />
              </div>
            </div>
          </section>
        )}

        {/* ---- Langkah 5: Ringkasan & DP ---- */}
        {step === 5 && service && (
          <section aria-labelledby="step-konfirmasi">
            <h2 id="step-konfirmasi" className="font-display text-2xl font-semibold text-navy">
              Ringkasan booking
            </h2>
            <div className="mt-5 rounded-2xl border border-line bg-porcelain p-5">
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-navy/55">Layanan</dt>
                  <dd className="text-right font-medium text-navy">
                    {service.name}
                    <span className="block font-mono text-[11px] font-normal text-navy/50">
                      ±{service.duration_minutes} mnt
                    </span>
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-navy/55">Stilis</dt>
                  <dd className="text-right font-medium text-navy">
                    {draft.artistId === "any" ? "Any Available Artist" : artist?.name}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-navy/55">Jadwal</dt>
                  <dd className="text-right text-navy">
                    {dateLong(draft.date!)} ·{" "}
                    <span className="font-mono">{timeLabel(draft.time!)}</span>
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-navy/55">Referensi</dt>
                  <dd className="text-right text-xs text-navy/75">{refName || "—"}</dd>
                </div>
                <div className="flex justify-between gap-4 border-t border-line pt-3">
                  <dt className="font-medium text-navy">Total</dt>
                  <dd className="font-mono font-semibold tabular-nums text-navy">
                    {rupiah(service.price)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="font-medium text-plum">DP saat booking (40%)</dt>
                  <dd className="text-right">
                    <span className="font-mono font-semibold tabular-nums text-plum">
                      {rupiah(Math.round(service.price * DP_RATE))}
                    </span>
                    <span className="block font-mono text-[11px] text-navy/55">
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
                className="mt-4 flex items-start gap-2 rounded-xl bg-plum-soft p-3.5 text-xs font-medium text-plum"
              >
                <AlertTriangle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                {errors.slot}
              </p>
            )}
          </section>
        )}
          </motion.div>
        </AnimatePresence>

        {/* Nav bawah wizard */}
        <div className="mt-8 flex items-center justify-between gap-3 border-t border-line pt-5">
          <button
            type="button"
            onClick={back}
            disabled={step === 1}
            className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-4 py-2.5 text-sm font-medium text-navy transition-colors hover:bg-mist disabled:opacity-40"
          >
            <ChevronLeft size={16} aria-hidden="true" />
            Kembali
          </button>
          {step < 5 ? (
            <button
              type="button"
              onClick={next}
              className="inline-flex items-center gap-1 rounded-full bg-cobalt px-6 py-2.5 text-sm font-semibold text-surface transition-colors hover:bg-cobalt-deep"
            >
              Lanjut
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={() => void confirmBooking()}
              className="inline-flex items-center gap-2 rounded-full bg-cobalt px-6 py-2.5 text-sm font-semibold text-surface transition-colors hover:bg-cobalt-deep disabled:opacity-60"
            >
              {submitting && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
              {submitting ? "Menyimpan..." : "Buat Booking & Bayar DP"}
            </button>
          )}
        </div>
      </div>

      {/* Live Sticky Summary Sidebar */}
      <aside
        aria-label="Ringkasan pilihan sementara"
        className="rounded-3xl border border-line bg-surface p-5 sm:p-6 lg:sticky lg:top-24"
      >
        <p className="font-mono text-[11px] uppercase tracking-wider text-cobalt">
          Ringkasan Pilihan
        </p>

        {service ? (
          <div className="mt-4 flex items-center gap-3.5 border-b border-line pb-4">
            <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-mist">
              <Image
                src={service.image_url ?? "/images/cat-gel-polish.jpg"}
                alt={service.name}
                fill
                sizes="64px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-base font-semibold text-navy">
                {service.name}
              </p>
              <p className="font-mono text-xs text-navy/55">
                {service.category} · ±{service.duration_minutes} mnt
              </p>
            </div>
          </div>
        ) : (
          <p className="mt-3 border-b border-line pb-4 text-sm text-navy/50">
            Pilih layanan di langkah 1 untuk melihat estimasi harga & DP.
          </p>
        )}

        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-navy/55">Stilis</dt>
            <dd className="text-right font-medium text-navy">
              {draft.artistId === "any"
                ? "Any Available Artist"
                : artist?.name ?? "Belum dipilih"}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-navy/55">Jadwal</dt>
            <dd className="text-right text-navy">
              {draft.date ? (
                <>
                  {dateLabel(draft.date)}
                  {draft.time ? (
                    <>
                      {" · "}
                      <span className="font-mono">{timeLabel(draft.time)}</span>
                    </>
                  ) : null}
                </>
              ) : (
                <span className="text-navy/45">Belum dipilih</span>
              )}
            </dd>
          </div>
          <div className="flex justify-between gap-3 border-t border-line pt-3">
            <dt className="font-medium text-navy">Total</dt>
            <dd className="font-mono font-semibold tabular-nums text-navy">
              {service ? rupiah(service.price) : "—"}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="font-medium text-plum">DP (40%)</dt>
            <dd className="font-mono font-semibold tabular-nums text-plum">
              {service ? rupiah(Math.round(service.price * DP_RATE)) : "—"}
            </dd>
          </div>
        </dl>
      </aside>
      </div>
    </div>
  );
}
