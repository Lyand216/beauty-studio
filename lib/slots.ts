import { ARTISTS, SERVICES } from "./data";
import { OPEN_DAYS, HOURS_SLOTS, toISODate } from "./format";
import type { BlockedSlot, Booking, NailArtist, ScheduleSlot } from "./types";

function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

/**
 * Hash deterministik kecil supaya ketersediaan slot terlihat "hidup"
 * tapi konsisten antar render/paging (bukan Math.random).
 */
function hash(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0;
  }
  return h;
}

/** Daftar 14 hari ke depan, tanpa Senin (studio tutup) */
export function upcomingDates(count = 14, includeToday = false): string[] {
  const dates: string[] = [];
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  if (includeToday && OPEN_DAYS.includes(d.getDay())) {
    dates.push(toISODate(d));
  }
  while (dates.length < count) {
    d.setDate(d.getDate() + 1);
    if (OPEN_DAYS.includes(d.getDay())) {
      dates.push(toISODate(d));
    }
  }
  return dates;
}

export function isStudioOpen(dateISO: string): boolean {
  const [y, m, d] = dateISO.split("-").map(Number);
  return OPEN_DAYS.includes(new Date(y, m - 1, d).getDay());
}

/**
 * Buat ScheduleSlots sesuai model data: artist × 14 hari × jam buka.
 * is_booked = dibooking pelanggan (mengenai durasi layanan, bukan hanya jam
 * mulai) ATAU diblokir admin ATAU blok acak deterministik (simulasi studio
 * yang sudah berjalan). Senin (studio tutup): semua slot nonaktif.
 */
export function buildSlots(
  dateISO: string,
  bookings: Booking[],
  blocked: BlockedSlot[],
): ScheduleSlot[] {
  const isOpen = isStudioOpen(dateISO);
  const durationById = new Map(SERVICES.map((s) => [s.id, s.duration_minutes]));
  const slots: ScheduleSlot[] = [];
  for (const artist of ARTISTS.filter((a) => a.is_active)) {
    for (const time of HOURS_SLOTS) {
      const seed = hash(`${artist.id}|${dateISO}|${time}`);
      const randomBusy = seed % 5 === 0; // ~20% terisi histori
      const booked = bookings.some((b) => {
        if (b.status === "cancelled") return false;
        if (b.booking_date !== dateISO || b.artist_id !== artist.id) return false;
        // Booking menempati [mulai, mulai + durasi); slot tabrak bila cakupan
        // jam-nya beririsan.
        const dur = durationById.get(b.service_id) ?? 60;
        const start = toMinutes(b.booking_time);
        const end = start + dur;
        const slotStart = toMinutes(time);
        const slotEnd = slotStart + 60;
        return start < slotEnd && slotStart < end;
      });
      const blockedSlot = blocked.some(
        (b) =>
          b.date === dateISO &&
          b.time_slot === time &&
          (b.artist_id === "all" || b.artist_id === artist.id),
      );
      slots.push({
        id: `slot-${artist.id}-${dateISO}-${time}`,
        artist_id: artist.id,
        date: dateISO,
        time_slot: time,
        is_booked: !isOpen || booked || blockedSlot || randomBusy,
      });
    }
  }
  return slots;
}

/** Ketersediaan per jam (Level 1: gabungan semua artist) untuk wizard */
export function availabilityFor(
  dateISO: string,
  bookings: Booking[],
  blocked: BlockedSlot[],
): Record<string, { free: number; anyArtist: NailArtist["id"] | null }> {
  const slots = buildSlots(dateISO, bookings, blocked);
  const result: Record<string, { free: number; anyArtist: NailArtist["id"] | null }> = {};
  for (const time of HOURS_SLOTS) {
    const free = slots.filter((s) => s.time_slot === time && !s.is_booked);
    result[time] = {
      free: free.length,
      anyArtist: free[0]?.artist_id ?? null,
    };
  }
  return result;
}

/** Artist yang bebas pada slot tertentu (untuk "Any Available Artist") */
export function freeArtistsAt(
  dateISO: string,
  time: string,
  bookings: Booking[],
  blocked: BlockedSlot[],
): string[] {
  return buildSlots(dateISO, bookings, blocked)
    .filter((s) => s.time_slot === time && !s.is_booked)
    .map((s) => s.artist_id);
}

/** Validasi: apakah kombinasi pilihan masih tersedia */
export function slotIsFree(
  dateISO: string,
  time: string,
  artistId: string,
  bookings: Booking[],
  blocked: BlockedSlot[],
): boolean {
  return freeArtistsAt(dateISO, time, bookings, blocked).includes(artistId);
}
