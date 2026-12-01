import { ARTISTS, SERVICES } from "./data";
import { OPEN_DAYS, HOURS_SLOTS, toISODate } from "./format";
import type {
  BlockedSlot,
  Booking,
  NailArtist,
  ScheduleSlot,
  Service,
} from "./types";

function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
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

const STUDIO_CLOSE_MINUTES = 20 * 60;

/**
 * Buat ScheduleSlots murni dari data nyata:
 * artist × jam buka × bookings aktif (memeriksa irisan durasi layanan baru vs lama)
 * + blocked_slots dari admin + jam tutup studio (20.00) + hari tutup studio (Senin).
 */
export function buildSlots(
  dateISO: string,
  bookings: Booking[],
  blocked: BlockedSlot[],
  services: Service[] = SERVICES,
  requestedDuration = 60,
  artists: NailArtist[] = ARTISTS,
): ScheduleSlot[] {
  const isOpen = isStudioOpen(dateISO);
  const durationById = new Map(services.map((s) => [s.id, s.duration_minutes]));
  const safeDuration = Math.max(15, requestedDuration);
  const slots: ScheduleSlot[] = [];

  for (const artist of artists.filter((a) => a.is_active)) {
    for (const time of HOURS_SLOTS) {
      const slotStart = toMinutes(time);
      const slotEnd = slotStart + safeDuration;
      const exceedsClosing = slotEnd > STUDIO_CLOSE_MINUTES;

      const booked = bookings.some((b) => {
        if (b.status === "cancelled") return false;
        if (b.booking_date !== dateISO || b.artist_id !== artist.id) return false;
        const dur = durationById.get(b.service_id) ?? 60;
        const existingStart = toMinutes(b.booking_time);
        const existingEnd = existingStart + dur;
        return existingStart < slotEnd && slotStart < existingEnd;
      });
      const blockedSlot = blocked.some((b) => {
        if (b.date !== dateISO) return false;
        if (b.artist_id !== "all" && b.artist_id !== artist.id) return false;
        const blkStart = toMinutes(b.time_slot);
        const blkEnd = blkStart + 60;
        return blkStart < slotEnd && slotStart < blkEnd;
      });
      slots.push({
        id: `slot-${artist.id}-${dateISO}-${time}`,
        artist_id: artist.id,
        date: dateISO,
        time_slot: time,
        is_booked: !isOpen || exceedsClosing || booked || blockedSlot,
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
  services: Service[] = SERVICES,
  requestedDuration = 60,
  artists: NailArtist[] = ARTISTS,
): Record<string, { free: number; anyArtist: NailArtist["id"] | null }> {
  const slots = buildSlots(
    dateISO,
    bookings,
    blocked,
    services,
    requestedDuration,
    artists,
  );
  const result: Record<
    string,
    { free: number; anyArtist: NailArtist["id"] | null }
  > = {};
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
  services: Service[] = SERVICES,
  requestedDuration = 60,
  artists: NailArtist[] = ARTISTS,
): string[] {
  return buildSlots(
    dateISO,
    bookings,
    blocked,
    services,
    requestedDuration,
    artists,
  )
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
  services: Service[] = SERVICES,
  requestedDuration = 60,
  artists: NailArtist[] = ARTISTS,
): boolean {
  return freeArtistsAt(
    dateISO,
    time,
    bookings,
    blocked,
    services,
    requestedDuration,
    artists,
  ).includes(artistId);
}
