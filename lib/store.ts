"use client";

import { useSyncExternalStore } from "react";
import { seedBookings } from "./data";
import type { BlockedSlot, Booking, BookingDraft, Service } from "./types";

/**
 * "Database" demo: semua data di localStorage, dibaca lewat
 * useSyncExternalStore (tidak lewat state + effect).
 */

const BOOKINGS_KEY = "beauty.bookings";
const BLOCKED_KEY = "beauty.blocked";
const DRAFT_KEY = "beauty.draft";
const SERVICES_KEY = "beauty.services";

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

function areSame<T>(prev: { raw: string | null; value: T } | null, raw: string | null): prev is { raw: string | null; value: T } {
  return prev !== null && prev.raw === raw;
}

/* ---------------- Bookings ---------------- */

const EMPTY_BOOKINGS: Booking[] = [];
let bookingsCache: { raw: string | null; value: Booking[] } | null = null;

function bookingsSnapshot(): Booking[] {
  if (typeof window === "undefined") return EMPTY_BOOKINGS;
  const raw = window.localStorage.getItem(BOOKINGS_KEY);
  if (raw === null) {
    // seed sekali saat pertama kali dipakai (bagai database baru)
    const seeded = seedBookings();
    window.localStorage.setItem(BOOKINGS_KEY, JSON.stringify(seeded));
    bookingsCache = { raw: JSON.stringify(seeded), value: seeded };
    return seeded;
  }
  if (areSame(bookingsCache, raw)) return bookingsCache.value;
  const value = parseOrNull<Booking[]>(raw) ?? [];
  bookingsCache = { raw, value };
  return value;
}

export function useBookings(): Booking[] {
  return useSyncExternalStore(subscribe, bookingsSnapshot, () => EMPTY_BOOKINGS);
}

export function setBookings(next: Booking[]) {
  window.localStorage.setItem(BOOKINGS_KEY, JSON.stringify(next));
  emit();
}

export function addBooking(booking: Booking) {
  setBookings([...bookingsSnapshot(), booking]);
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
  setBookings([...bookingsSnapshot(), booking]);
  return booking;
}

/** Ubah status booking, kembalikan daftar terbaru */
export function updateBookingStatus(id: string, status: Booking["status"]): Booking[] {
  const next = bookingsSnapshot().map((b) => (b.id === id ? { ...b, status } : b));
  setBookings(next);
  return next;
}

export function findBookings(query: string): Booking[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const digits = q.replace(/\D/g, "");
  return bookingsSnapshot().filter(
    (b) =>
      b.booking_code.toLowerCase() === q ||
      (digits.length > 0 && b.customer_phone.replace(/\D/g, "").endsWith(digits)),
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
  return useSyncExternalStore(subscribe, blockedSnapshot, () => EMPTY_BLOCKED);
}

export function setBlockedSlots(next: BlockedSlot[]) {
  window.localStorage.setItem(BLOCKED_KEY, JSON.stringify(next));
  emit();
}

export function addBlockedSlot(entry: Omit<BlockedSlot, "id">) {
  const id = `blk-${Math.random().toString(36).slice(2, 8)}`;
  setBlockedSlots([...blockedSnapshot(), { ...entry, id }]);
}

export function removeBlockedSlot(id: string) {
  setBlockedSlots(blockedSnapshot().filter((b) => b.id !== id));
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
  return useSyncExternalStore(subscribe, servicesSnapshot, () => null);
}

export function saveServiceOverride(list: Service[]) {
  window.localStorage.setItem(SERVICES_KEY, JSON.stringify(list));
  emit();
}

export function clearServiceOverride() {
  window.localStorage.removeItem(SERVICES_KEY);
  emit();
}

export function newBookingCode(): string {
  const alphabet = "0123456789ABCDEFGHJKMNPQRSTUVWXYZ";
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `MNK-${suffix}`;
}
