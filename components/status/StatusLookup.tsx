"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { CreditCard, Loader2, RefreshCw, Search, XCircle } from "lucide-react";
import { SERVICES } from "@/lib/data";
import { dateLong, rupiah, timeLabel } from "@/lib/format";
import {
  searchBookings,
  updateBookingStatus,
  useArtists,
  useServiceOverride,
} from "@/lib/store";
import type { Booking } from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";

function BookingCard({
  booking,
  onUpdated,
}: {
  booking: Booking;
  onUpdated: () => Promise<void>;
}) {
  const services = useServiceOverride() ?? SERVICES;
  const artists = useArtists();
  const service = services.find((s) => s.id === booking.service_id);
  const artist = artists.find((a) => a.id === booking.artist_id);

  const [payLoading, setPayLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState("");
  const [openedPay, setOpenedPay] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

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

  async function handlePay() {
    setPayLoading(true);
    setError("");
    try {
      const res = await fetch("/api/payment/midtrans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: booking.id,
          orderId: booking.booking_code,
        }),
      });
      const data = (await res.json()) as {
        token?: string;
        redirect_url?: string;
        error?: string;
      };
      if (!res.ok || !data.token) {
        setError(data.error || "Gagal membuka pembayaran Midtrans.");
        return;
      }
      setOpenedPay(true);

      if (window.snap && midtransClientKey) {
        window.snap.pay(data.token, {
          onSuccess: () => {
            void handleCheckStatus();
          },
          onPending: () => {
            void handleCheckStatus();
          },
          onError: () => {
            setError("Pembayaran gagal atau dibatalkan.");
          },
        });
      } else if (data.redirect_url) {
        window.open(data.redirect_url, "_blank", "noopener,noreferrer");
      }
    } catch {
      setError("Tidak dapat terhubung ke server pembayaran.");
    } finally {
      setPayLoading(false);
    }
  }

  async function handleCheckStatus() {
    setChecking(true);
    setError("");
    try {
      const res = await fetch(
        `/api/payment/status?orderId=${encodeURIComponent(booking.booking_code)}&bookingId=${encodeURIComponent(booking.id)}`,
      );
      const data = (await res.json()) as {
        booking_status?: Booking["status"];
      };
      if (data.booking_status && data.booking_status !== booking.status) {
        await onUpdated();
      }
    } catch {
      setError("Gagal mengecek status pembayaran.");
    } finally {
      setChecking(false);
    }
  }

  async function handleCancel() {
    setCancelling(true);
    setError("");
    try {
      await updateBookingStatus(booking.id, "cancelled", {
        bookingCode: booking.booking_code,
      });
      setConfirmCancel(false);
      await onUpdated();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal membatalkan booking.",
      );
      setConfirmCancel(false);
    } finally {
      setCancelling(false);
    }
  }

  const hasImageRef =
    Boolean(booking.custom_design_url) &&
    booking.custom_design_url!.startsWith("http");

  return (
    <li className="rounded-2xl border border-line bg-surface p-5 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 pb-3">
        <p className="font-mono text-sm font-semibold text-navy">
          {booking.booking_code}
        </p>
        <StatusBadge status={booking.status} />
      </div>
      <dl className="mt-4 grid gap-x-6 gap-y-2.5 text-sm sm:grid-cols-2">
        <div className="flex justify-between gap-4 sm:block">
          <dt className="text-navy/50 sm:text-xs">Layanan</dt>
          <dd className="font-medium text-navy">{service?.name ?? "—"}</dd>
        </div>
        <div className="flex justify-between gap-4 sm:block">
          <dt className="text-navy/50 sm:text-xs">Stilis</dt>
          <dd className="font-medium text-navy">{artist?.name ?? "—"}</dd>
        </div>
        <div className="flex justify-between gap-4 sm:block">
          <dt className="text-navy/50 sm:text-xs">Jadwal</dt>
          <dd className="text-navy">
            {dateLong(booking.booking_date)} ·{" "}
            <span className="font-mono">{timeLabel(booking.booking_time)}</span>
          </dd>
        </div>
        <div className="flex justify-between gap-4 sm:block">
          <dt className="text-navy/50 sm:text-xs">Total / DP (40%)</dt>
          <dd className="font-mono font-semibold tabular-nums text-navy">
            {rupiah(booking.total_price)}{" "}
            <span className="font-normal text-plum">
              (DP {rupiah(booking.dp_amount)})
            </span>
          </dd>
        </div>
      </dl>

      {hasImageRef && (
        <div className="mt-4 flex items-center gap-3">
          <a
            href={booking.custom_design_url}
            target="_blank"
            rel="noreferrer"
            className="block overflow-hidden rounded-xl border border-line"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={booking.custom_design_url}
              alt="Foto referensi desain"
              className="size-16 object-cover"
            />
          </a>
          <p className="text-xs text-navy/60">Foto referensi desain terlampir</p>
        </div>
      )}

      {booking.notes && (
        <p className="mt-4 rounded-xl bg-mist/70 px-3.5 py-2.5 text-xs text-navy/75">
          Catatan: {booking.notes}
        </p>
      )}

      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-plum-soft px-3 py-2 text-xs font-medium text-plum">
          {error}
        </p>
      )}

      {booking.status === "pending" && (
        <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-line/70 pt-4">
          <button
            type="button"
            disabled={payLoading}
            onClick={() => void handlePay()}
            className="inline-flex items-center gap-2 rounded-full bg-cobalt px-4 py-2 text-xs font-semibold text-surface transition-colors hover:bg-cobalt-deep disabled:opacity-60"
          >
            {payLoading ? (
              <Loader2 size={14} className="animate-spin" aria-hidden="true" />
            ) : (
              <CreditCard size={14} aria-hidden="true" />
            )}
            Bayar DP via Midtrans
          </button>

          {openedPay && (
            <button
              type="button"
              disabled={checking}
              onClick={() => void handleCheckStatus()}
              className="inline-flex items-center gap-1.5 rounded-full border border-cobalt/30 bg-mist px-4 py-2 text-xs font-medium text-cobalt hover:bg-cobalt/15 disabled:opacity-60"
            >
              <RefreshCw
                size={13}
                className={checking ? "animate-spin" : ""}
                aria-hidden="true"
              />
              Cek Status Pembayaran
            </button>
          )}

          <button
            type="button"
            disabled={cancelling}
            onClick={() => setConfirmCancel(true)}
            className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-2 text-xs font-medium text-navy/70 transition-colors hover:border-plum/40 hover:bg-plum-soft hover:text-plum disabled:opacity-60"
          >
            <XCircle size={14} aria-hidden="true" />
            Batalkan Booking
          </button>
        </div>
      )}

      <ConfirmDialog
        open={confirmCancel}
        title={`Batalkan booking ${booking.booking_code}?`}
        description="Slot jadwal kamu akan dilepas kembali untuk pelanggan lain."
        confirmLabel="Ya, batalkan"
        onConfirm={() => void handleCancel()}
        onClose={() => setConfirmCancel(false)}
      />
    </li>
  );
}

function LookupInner() {
  const params = useSearchParams();
  const kodeParam = params.get("kode");
  const [query, setQuery] = useState(kodeParam ?? "");
  const [searched, setSearched] = useState<string | null>(kodeParam);
  const [results, setResults] = useState<Booking[] | null>(null);
  const [loading, setLoading] = useState(Boolean(kodeParam?.trim()));
  const [searchError, setSearchError] = useState("");

  const runSearch = useCallback(async (value: string) => {
    const trimmed = value.trim();
    setSearched(trimmed);
    setQuery(value);
    if (!trimmed) {
      setResults(null);
      return;
    }
    setLoading(true);
    setSearchError("");
    try {
      const found = await searchBookings(trimmed);
      setResults(found);
    } catch (err) {
      setSearchError(
        err instanceof Error ? err.message : "Gagal mencari data booking.",
      );
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initial = kodeParam?.trim();
    if (!initial) return;
    let cancelled = false;
    searchBookings(initial)
      .then((found) => {
        if (!cancelled) {
          setResults(found);
          setSearchError("");
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setSearchError(
            err instanceof Error ? err.message : "Gagal mencari data booking.",
          );
          setResults([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [kodeParam]);

  return (
    <div className="mt-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runSearch(query);
        }}
        className="flex gap-2"
      >
        <label htmlFor="query" className="sr-only">
          Kode booking atau nomor WhatsApp
        </label>
        <input
          id="query"
          className="w-full rounded-xl border border-line bg-surface px-4 py-3 font-mono text-sm text-navy placeholder:text-navy/40 focus:border-cobalt"
          placeholder="MNK-8F32 atau 08xxxxxxxxxx"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-cobalt px-5 py-3 text-sm font-medium text-surface transition-colors duration-150 hover:bg-cobalt-deep disabled:opacity-60"
        >
          {loading ? (
            <Loader2 size={16} className="animate-spin" aria-hidden="true" />
          ) : (
            <Search size={16} aria-hidden="true" />
          )}
          <span className="hidden sm:inline">Cari</span>
        </button>
      </form>

      {searchError && (
        <p role="alert" className="mt-4 rounded-xl bg-plum-soft px-4 py-3 text-xs font-medium text-plum">
          {searchError}
        </p>
      )}

      {loading && results === null ? (
        <div className="mt-8 h-32 animate-pulse rounded-2xl bg-mist" aria-hidden="true" />
      ) : results && results.length > 0 ? (
        <ul className="mt-8 space-y-4">
          {results.map((b) => (
            <BookingCard
              key={b.id}
              booking={b}
              onUpdated={() => runSearch(searched ?? query)}
            />
          ))}
        </ul>
      ) : query === "" && searched === null ? (
        <p className="mt-8 rounded-2xl border border-dashed border-line bg-surface p-8 text-center text-sm text-navy/55">
          Hasil pencarian tampil di sini.
        </p>
      ) : searched ? (
        <div className="mt-8 rounded-2xl border border-dashed border-line bg-surface p-8 text-center">
          <p className="text-sm text-navy/65">
            Tidak ada booking yang cocok. Cek lagi kode atau nomor WhatsApp, ya.
          </p>
          <Link
            href="/booking"
            className="mt-3 inline-block text-sm font-medium text-cobalt underline underline-offset-4"
          >
            Buat booking baru
          </Link>
        </div>
      ) : null}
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
