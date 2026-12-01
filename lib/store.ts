"use client";

import { useEffect, useSyncExternalStore } from "react";
import { ARTISTS, SERVICES } from "./data";
import { isSupabaseConfigured } from "./supabase";
import type {
  BlockedSlot,
  Booking,
  BookingDraft,
  NailArtist,
  Service,
} from "./types";

const DRAFT_KEY = "beauty.draft.v1";

export type StorageMode = "supabase" | "unconfigured";
export type SyncState = "idle" | "syncing" | "synced" | "error";

/* ---------------- Pub/Sub for useSyncExternalStore ---------------- */

const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  if (typeof window !== "undefined") {
    const onStorage = (e: StorageEvent) => {
      if (e.key === DRAFT_KEY) cb();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(cb);
      window.removeEventListener("storage", onStorage);
    };
  }
  return () => {
    listeners.delete(cb);
  };
}

function emit() {
  listeners.forEach((l) => l());
}

function parseOrNull<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/* ---------------- In-Memory Store (Database-First) ---------------- */

const EMPTY_BOOKINGS: Booking[] = [];
const EMPTY_BLOCKED: BlockedSlot[] = [];

let memBookings: Booking[] = EMPTY_BOOKINGS;
let memBlocked: BlockedSlot[] = EMPTY_BLOCKED;
let memServices: Service[] | null = null;
let memArtists: NailArtist[] = ARTISTS;

let syncState: SyncState = "idle";
let hasHydratedSupabase = false;
let activeRefresh: Promise<void> | null = null;

function setSyncState(next: SyncState) {
  syncState = next;
  emit();
}

export function useStorageMode(): StorageMode {
  return isSupabaseConfigured() ? "supabase" : "unconfigured";
}

export function useSyncStatus(): SyncState {
  return useSyncExternalStore(
    subscribe,
    () => syncState,
    () => "idle",
  );
}

function assertConfigured(): void {
  if (!isSupabaseConfigured()) {
    throw new Error(
      "Database Supabase belum dikonfigurasi. Periksa environment variables.",
    );
  }
}

/** Tarik data terbaru dari server API / PostgreSQL */
export async function refreshStore(): Promise<void> {
  if (typeof window === "undefined" || !isSupabaseConfigured()) return;
  if (activeRefresh) return activeRefresh;

  activeRefresh = (async () => {
    hasHydratedSupabase = true;
    setSyncState("syncing");
    try {
      const [catalogRes, bookingsRes] = await Promise.all([
        fetch("/api/catalog", { cache: "no-store" }),
        fetch("/api/bookings", { cache: "no-store" }),
      ]);

      if (!catalogRes.ok || !bookingsRes.ok) {
        throw new Error("Gagal sinkronisasi data dari server.");
      }

      const catalog = (await catalogRes.json()) as {
        services?: Service[];
        artists?: NailArtist[];
        blockedSlots?: BlockedSlot[];
      };
      const bookingsJson = (await bookingsRes.json()) as {
        bookings?: Booking[];
      };

      if (Array.isArray(catalog.services) && catalog.services.length > 0) {
        memServices = catalog.services;
      }
      if (Array.isArray(catalog.artists) && catalog.artists.length > 0) {
        memArtists = catalog.artists;
      }
      if (Array.isArray(catalog.blockedSlots)) {
        memBlocked = catalog.blockedSlots;
      }
      if (Array.isArray(bookingsJson.bookings)) {
        memBookings = bookingsJson.bookings;
      }

      setSyncState("synced");
    } catch (err) {
      console.error("[supabase] refreshStore failed:", err);
      setSyncState("error");
    } finally {
      activeRefresh = null;
    }
  })();

  return activeRefresh;
}

export async function hydrateFromSupabase(): Promise<void> {
  if (hasHydratedSupabase) return;
  return refreshStore();
}

function useSupabaseHydration() {
  useEffect(() => {
    if (isSupabaseConfigured() && !hasHydratedSupabase) {
      void hydrateFromSupabase();
    }
  }, []);
}

/* ---------------- Artists ---------------- */

export function useArtists(): NailArtist[] {
  useSupabaseHydration();
  return useSyncExternalStore(
    subscribe,
    () => memArtists,
    () => ARTISTS,
  );
}

/* ---------------- Bookings ---------------- */

export function useBookings(): Booking[] {
  useSupabaseHydration();
  return useSyncExternalStore(
    subscribe,
    () => memBookings,
    () => EMPTY_BOOKINGS,
  );
}

/** Simpan booking baru secara database-first via POST /api/bookings */
export async function persistBooking(
  fields: Omit<Booking, "id" | "booking_code" | "created_at">,
): Promise<Booking> {
  assertConfigured();
  setSyncState("syncing");
  try {
    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(fields),
    });
    const data = (await res.json()) as { booking?: Booking; error?: string };
    if (!res.ok || !data.booking) {
      setSyncState("error");
      throw new Error(data.error || "Gagal menyimpan booking.");
    }
    memBookings = [data.booking, ...memBookings];
    setSyncState("synced");
    return data.booking;
  } catch (err) {
    setSyncState("error");
    throw err;
  }
}

/** Ubah status booking secara database-first via PATCH /api/bookings/[id] */
export async function updateBookingStatus(
  id: string,
  status: Booking["status"],
  opts?: { bookingCode?: string },
): Promise<Booking[]> {
  assertConfigured();
  setSyncState("syncing");
  try {
    const res = await fetch(`/api/bookings/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, bookingCode: opts?.bookingCode }),
    });
    const data = (await res.json()) as { booking?: Booking; error?: string };
    if (!res.ok || !data.booking) {
      setSyncState("error");
      throw new Error(data.error || "Gagal memperbarui status booking.");
    }
    memBookings = memBookings.map((b) => (b.id === id ? data.booking! : b));
    setSyncState("synced");
    return memBookings;
  } catch (err) {
    setSyncState("error");
    throw err;
  }
}

/** Cari booking langsung di PostgreSQL */
export async function searchBookings(query: string): Promise<Booking[]> {
  const q = query.trim();
  if (!q) return [];
  assertConfigured();

  const res = await fetch(`/api/bookings?query=${encodeURIComponent(q)}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error("Gagal mencari data booking.");
  }
  const data = (await res.json()) as { bookings?: Booking[] };
  return data.bookings ?? [];
}

/* ---------------- Blocked slots ---------------- */

export function useBlockedSlots(): BlockedSlot[] {
  useSupabaseHydration();
  return useSyncExternalStore(
    subscribe,
    () => memBlocked,
    () => EMPTY_BLOCKED,
  );
}

export async function addBlockedSlot(
  entry: Omit<BlockedSlot, "id">,
): Promise<BlockedSlot> {
  assertConfigured();
  setSyncState("syncing");
  try {
    const res = await fetch("/api/blocked-slots", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entry),
    });
    const data = (await res.json()) as {
      blockedSlot?: BlockedSlot;
      error?: string;
    };
    if (!res.ok || !data.blockedSlot) {
      setSyncState("error");
      throw new Error(data.error || "Gagal memblokir slot.");
    }
    memBlocked = [...memBlocked, data.blockedSlot];
    setSyncState("synced");
    return data.blockedSlot;
  } catch (err) {
    setSyncState("error");
    throw err;
  }
}

export async function removeBlockedSlot(id: string): Promise<void> {
  assertConfigured();
  setSyncState("syncing");
  try {
    const res = await fetch(
      `/api/blocked-slots?id=${encodeURIComponent(id)}`,
      { method: "DELETE" },
    );
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setSyncState("error");
      throw new Error(data.error || "Gagal membuka blokir slot.");
    }
    memBlocked = memBlocked.filter((b) => b.id !== id);
    setSyncState("synced");
  } catch (err) {
    setSyncState("error");
    throw err;
  }
}

/* ---------------- Booking draft (pure client wizard resume) ---------------- */

const EMPTY_DRAFT: BookingDraft = {};
let draftCache: { raw: string | null; value: BookingDraft } | null = null;

function draftSnapshot(): BookingDraft {
  if (typeof window === "undefined") return EMPTY_DRAFT;
  const raw = window.localStorage.getItem(DRAFT_KEY);
  if (draftCache && draftCache.raw === raw) {
    return draftCache.value;
  }
  const value = parseOrNull<BookingDraft>(raw) ?? {};
  draftCache = { raw, value };
  return value;
}

export function useDraft(): BookingDraft {
  return useSyncExternalStore(subscribe, draftSnapshot, () => EMPTY_DRAFT);
}

export function getDraft(): BookingDraft {
  return typeof window === "undefined" ? EMPTY_DRAFT : draftSnapshot();
}

export function updateDraft(patch: Partial<BookingDraft>) {
  window.localStorage.setItem(
    DRAFT_KEY,
    JSON.stringify({ ...draftSnapshot(), ...patch }),
  );
  emit();
}

export function clearDraft() {
  window.localStorage.removeItem(DRAFT_KEY);
  emit();
}

/* ---------------- Services (katalog layanan) ---------------- */

export function useServiceOverride(): Service[] | null {
  useSupabaseHydration();
  return useSyncExternalStore(
    subscribe,
    () => memServices,
    () => SERVICES,
  );
}

export async function saveServiceOverride(list: Service[]): Promise<void> {
  assertConfigured();
  setSyncState("syncing");
  try {
    const res = await fetch("/api/services", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ services: list }),
    });
    const data = (await res.json()) as {
      services?: Service[];
      error?: string;
    };
    if (!res.ok) {
      setSyncState("error");
      throw new Error(data.error || "Gagal menyimpan layanan.");
    }
    memServices = data.services ?? list;
    setSyncState("synced");
  } catch (err) {
    setSyncState("error");
    throw err;
  }
}
