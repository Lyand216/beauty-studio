"use client";

import { useEffect, useSyncExternalStore } from "react";
import { SERVICES, seedBookings } from "./data";
import { getSupabaseClient, isSupabaseConfigured } from "./supabase";
import type { BlockedSlot, Booking, BookingDraft, Service } from "./types";

/**
 * Reactive Store — Supabase-first dengan fallback localStorage otomatis.
 * - Jika NEXT_PUBLIC_SUPABASE_URL & NEXT_PUBLIC_SUPABASE_ANON_KEY diisi,
 *   data dihidrasi dari PostgreSQL Supabase dan setiap mutasi disinkronkan.
 * - Jika belum diisi, aplikasi berjalan mulus di Local Demo Mode (localStorage).
 */

const BOOKINGS_KEY = "beauty.bookings";
const BLOCKED_KEY = "beauty.blocked";
const DRAFT_KEY = "beauty.draft";
const SERVICES_KEY = "beauty.services";

export type StorageMode = "supabase" | "local";
export type SyncState = "idle" | "syncing" | "synced" | "error";

const SUBSCRIBERS = new Set<() => void>();
function subscribe(listener: () => void) {
  SUBSCRIBERS.add(listener);
  return () => {
    SUBSCRIBERS.delete(listener);
  };
}
function emit() {
  SUBSCRIBERS.forEach((l) => l());
}

function parseOrNull<T>(raw: string | null): T | null {
  if (raw === null) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function areSame<T>(
  prev: { raw: string | null; value: T } | null,
  raw: string | null,
): prev is { raw: string | null; value: T } {
  return prev !== null && prev.raw === raw;
}

/* ---------------- Supabase Sync State ---------------- */

let syncState: SyncState = "idle";
let hasHydratedSupabase = false;

function setSyncState(next: SyncState) {
  syncState = next;
  emit();
}

export function useStorageMode(): StorageMode {
  return isSupabaseConfigured() ? "supabase" : "local";
}

export function useSyncStatus(): SyncState {
  return useSyncExternalStore(
    subscribe,
    () => syncState,
    () => "idle",
  );
}

/** Tarik data terbaru dari Supabase sekali saat client mount */
export async function hydrateFromSupabase(): Promise<void> {
  if (typeof window === "undefined") return;
  const supabase = getSupabaseClient();
  if (!supabase || hasHydratedSupabase) return;

  hasHydratedSupabase = true;
  setSyncState("syncing");

  try {
    const [bookingsRes, blockedRes, servicesRes] = await Promise.all([
      supabase.from("bookings").select("*").order("created_at", { ascending: false }),
      supabase.from("blocked_slots").select("*").order("date", { ascending: true }),
      supabase.from("services").select("*").order("sort_order", { ascending: true }),
    ]);

    if (!bookingsRes.error && bookingsRes.data) {
      window.localStorage.setItem(BOOKINGS_KEY, JSON.stringify(bookingsRes.data));
    }
    if (!blockedRes.error && blockedRes.data) {
      window.localStorage.setItem(BLOCKED_KEY, JSON.stringify(blockedRes.data));
    }
    if (!servicesRes.error && servicesRes.data && servicesRes.data.length > 0) {
      window.localStorage.setItem(SERVICES_KEY, JSON.stringify(servicesRes.data));
    }

    setSyncState("synced");
  } catch (err) {
    console.error("[supabase] hydrate failed, falling back to local cache:", err);
    setSyncState("error");
  }
}

function useSupabaseHydration() {
  useEffect(() => {
    if (isSupabaseConfigured() && !hasHydratedSupabase) {
      void hydrateFromSupabase();
    }
  }, []);
}

/* ---------------- Bookings ---------------- */

const EMPTY_BOOKINGS: Booking[] = [];
let bookingsCache: { raw: string | null; value: Booking[] } | null = null;

function bookingsSnapshot(): Booking[] {
  if (typeof window === "undefined") return EMPTY_BOOKINGS;
  const raw = window.localStorage.getItem(BOOKINGS_KEY);
  if (raw === null) {
    if (isSupabaseConfigured()) {
      return EMPTY_BOOKINGS;
    }
    const seeded = seedBookings();
    const serialized = JSON.stringify(seeded);
    window.localStorage.setItem(BOOKINGS_KEY, serialized);
    bookingsCache = { raw: serialized, value: seeded };
    return seeded;
  }
  if (areSame(bookingsCache, raw)) return bookingsCache.value;
  const value = parseOrNull<Booking[]>(raw) ?? [];
  bookingsCache = { raw, value };
  return value;
}

export function useBookings(): Booking[] {
  useSupabaseHydration();
  return useSyncExternalStore(subscribe, bookingsSnapshot, () => EMPTY_BOOKINGS);
}

export function setBookings(next: Booking[]) {
  window.localStorage.setItem(BOOKINGS_KEY, JSON.stringify(next));
  emit();

  const supabase = getSupabaseClient();
  if (supabase) {
    void (async () => {
      try {
        setSyncState("syncing");
        await supabase.from("bookings").delete().neq("id", "");
        if (next.length > 0) {
          await supabase.from("bookings").insert(next);
        }
        setSyncState("synced");
      } catch (err) {
        console.error("[supabase] setBookings sync error:", err);
        setSyncState("error");
      }
    })();
  }
}

export function addBooking(booking: Booking) {
  const next = [...bookingsSnapshot(), booking];
  window.localStorage.setItem(BOOKINGS_KEY, JSON.stringify(next));
  emit();

  const supabase = getSupabaseClient();
  if (supabase) {
    void (async () => {
      try {
        setSyncState("syncing");
        const { error } = await supabase.from("bookings").insert(booking);
        if (error) throw error;
        setSyncState("synced");
      } catch (err) {
        console.error("[supabase] addBooking error:", err);
        setSyncState("error");
      }
    })();
  }
}

/** Simpan booking baru: id, kode, dan created_at dibuat di sini (di luar render) */
export function persistBooking(
  fields: Omit<Booking, "id" | "booking_code" | "created_at">,
): Booking {
  const alphabet = "0123456789ABCDEFGHJKMNPQRSTUVWXYZ";
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  const booking: Booking = {
    ...fields,
    id: `bk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    booking_code: `MNK-${suffix}`,
    created_at: new Date().toISOString(),
  };
  addBooking(booking);
  return booking;
}

/** Ubah status booking, kembalikan daftar terbaru */
export function updateBookingStatus(
  id: string,
  status: Booking["status"],
): Booking[] {
  const next = bookingsSnapshot().map((b) =>
    b.id === id ? { ...b, status } : b,
  );
  window.localStorage.setItem(BOOKINGS_KEY, JSON.stringify(next));
  emit();

  const supabase = getSupabaseClient();
  if (supabase) {
    void (async () => {
      try {
        setSyncState("syncing");
        const { error } = await supabase
          .from("bookings")
          .update({ status })
          .eq("id", id);
        if (error) throw error;
        setSyncState("synced");
      } catch (err) {
        console.error("[supabase] updateBookingStatus error:", err);
        setSyncState("error");
      }
    })();
  }

  return next;
}

export function findBookings(query: string): Booking[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const digits = q.replace(/\D/g, "");
  return bookingsSnapshot().filter(
    (b) =>
      b.booking_code.toLowerCase() === q ||
      (digits.length > 0 &&
        b.customer_phone.replace(/\D/g, "").endsWith(digits)),
  );
}

/* ---------------- Blocked slots ---------------- */

const EMPTY_BLOCKED: BlockedSlot[] = [];
let blockedCache: { raw: string | null; value: BlockedSlot[] } | null = null;

function blockedSnapshot(): BlockedSlot[] {
  if (typeof window === "undefined") return EMPTY_BLOCKED;
  const raw = window.localStorage.getItem(BLOCKED_KEY);
  if (blockedCache && blockedCache.raw === raw) {
    return blockedCache.value;
  }
  const value = parseOrNull<BlockedSlot[]>(raw) ?? [];
  blockedCache = { raw, value };
  return value;
}

export function useBlockedSlots(): BlockedSlot[] {
  useSupabaseHydration();
  return useSyncExternalStore(subscribe, blockedSnapshot, () => EMPTY_BLOCKED);
}

export function setBlockedSlots(next: BlockedSlot[]) {
  window.localStorage.setItem(BLOCKED_KEY, JSON.stringify(next));
  emit();

  const supabase = getSupabaseClient();
  if (supabase) {
    void (async () => {
      try {
        setSyncState("syncing");
        await supabase.from("blocked_slots").delete().neq("id", "");
        if (next.length > 0) {
          await supabase.from("blocked_slots").insert(next);
        }
        setSyncState("synced");
      } catch (err) {
        console.error("[supabase] setBlockedSlots error:", err);
        setSyncState("error");
      }
    })();
  }
}

export function addBlockedSlot(entry: Omit<BlockedSlot, "id">) {
  const row: BlockedSlot = {
    ...entry,
    id: `blk-${Math.random().toString(36).slice(2, 8)}`,
  };
  const next = [...blockedSnapshot(), row];
  window.localStorage.setItem(BLOCKED_KEY, JSON.stringify(next));
  emit();

  const supabase = getSupabaseClient();
  if (supabase) {
    void (async () => {
      try {
        setSyncState("syncing");
        const { error } = await supabase.from("blocked_slots").insert(row);
        if (error) throw error;
        setSyncState("synced");
      } catch (err) {
        console.error("[supabase] addBlockedSlot error:", err);
        setSyncState("error");
      }
    })();
  }
}

export function removeBlockedSlot(id: string) {
  const next = blockedSnapshot().filter((b) => b.id !== id);
  window.localStorage.setItem(BLOCKED_KEY, JSON.stringify(next));
  emit();

  const supabase = getSupabaseClient();
  if (supabase) {
    void (async () => {
      try {
        setSyncState("syncing");
        const { error } = await supabase
          .from("blocked_slots")
          .delete()
          .eq("id", id);
        if (error) throw error;
        setSyncState("synced");
      } catch (err) {
        console.error("[supabase] removeBlockedSlot error:", err);
        setSyncState("error");
      }
    })();
  }
}

/* ---------------- Booking draft (resume wizard) ---------------- */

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

/* ---------------- Override layanan (dari admin) ---------------- */

let servicesCache: { raw: string | null; value: Service[] | null } | null = null;

function servicesSnapshot(): Service[] | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(SERVICES_KEY);
  if (servicesCache && servicesCache.raw === raw) {
    return servicesCache.value;
  }
  const value = parseOrNull<Service[]>(raw);
  servicesCache = { raw, value };
  return value;
}

/** Override layanan yang diubah admin — null kalau belum ada perubahan */
export function useServiceOverride(): Service[] | null {
  useSupabaseHydration();
  return useSyncExternalStore(subscribe, servicesSnapshot, () => null);
}

export function saveServiceOverride(list: Service[]) {
  window.localStorage.setItem(SERVICES_KEY, JSON.stringify(list));
  emit();

  const supabase = getSupabaseClient();
  if (supabase) {
    void (async () => {
      try {
        setSyncState("syncing");
        const payload = list.map((s, idx) => ({
          id: s.id,
          name: s.name,
          category: s.category,
          price: s.price,
          duration_minutes: s.duration_minutes,
          description: s.description,
          swatch: s.swatch,
          image_url: s.image_url ?? null,
          sort_order: idx + 1,
        }));
        const { error } = await supabase
          .from("services")
          .upsert(payload, { onConflict: "id" });
        if (error) throw error;
        setSyncState("synced");
      } catch (err) {
        console.error("[supabase] saveServiceOverride error:", err);
        setSyncState("error");
      }
    })();
  }
}

export function clearServiceOverride() {
  window.localStorage.removeItem(SERVICES_KEY);
  emit();

  const supabase = getSupabaseClient();
  if (supabase) {
    void (async () => {
      try {
        setSyncState("syncing");
        const payload = SERVICES.map((s, idx) => ({
          id: s.id,
          name: s.name,
          category: s.category,
          price: s.price,
          duration_minutes: s.duration_minutes,
          description: s.description,
          swatch: s.swatch,
          image_url: s.image_url ?? null,
          sort_order: idx + 1,
        }));
        await supabase.from("services").upsert(payload, { onConflict: "id" });
        setSyncState("synced");
      } catch (err) {
        console.error("[supabase] clearServiceOverride error:", err);
        setSyncState("error");
      }
    })();
  }
}

export function newBookingCode(): string {
  const alphabet = "0123456789ABCDEFGHJKMNPQRSTUVWXYZ";
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `MNK-${suffix}`;
}
