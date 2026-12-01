export const STUDIO = {
  name: "Beauty Studio",
  tagline: "Perhiasan paling personal kamu tumbuh sendiri.",
  address: "Jl. Riau No. 21, Bandung",
  phone: "+62 812-3456-7890",
  /** Format internasional untuk link wa.me */
  phoneIntl: "6281234567890",
  instagram: "@beauty.studio",
  instagramUrl: "https://instagram.com/beauty.studio",
} as const;

/** Senin tutup (getDay() === 1) */
export const OPEN_DAYS = [2, 3, 4, 5, 6, 0];

export const OPEN_HOURS = "Selasa–Minggu 10.00–20.00 · Senin tutup";

export const HOURS_SLOTS = [
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
  "17:00",
  "18:00",
  "19:00",
];

/** DP dibayar saat booking (40% dari total) */
export const DP_RATE = 0.4;

export function rupiah(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(value);
}

const DAYS_ID = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const MONTHS_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

/** "2026-03-14" → "Sab, 14 Mar" */
export function dateLabel(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return `${DAYS_ID[date.getDay()]}, ${d} ${MONTHS_ID[m - 1]}`;
}

/** "2026-03-14" → "2026-03-14" tetap, tapi dengan label panjang */
export function dateLong(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return `${DAYS_ID[date.getDay()]}, ${d} ${MONTHS_ID[m - 1]} ${y}`;
}

/** "14:00" → "14.00" */
export function timeLabel(time: string): string {
  return time.replace(":", ".");
}

/** "14:00" + 75 → "15.15" */
export function endTimeLabel(time: string, durationMinutes: number): string {
  const [h, m] = time.split(":").map(Number);
  const total = (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0) + durationMinutes;
  const endH = String(Math.floor(total / 60)).padStart(2, "0");
  const endM = String(total % 60).padStart(2, "0");
  return `${endH}.${endM}`;
}

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function waLink(phone: string, message: string): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
