export type ServiceCategory =
  | "3D Art"
  | "Gel Polish"
  | "French Manicure"
  | "Nail Extension"
  | "Express Manicure";

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  "3D Art",
  "Gel Polish",
  "French Manicure",
  "Nail Extension",
  "Express Manicure",
];

export interface Service {
  id: string;
  name: string;
  category: ServiceCategory;
  price: number;
  duration_minutes: number;
  description: string;
  /** Warna tile katalog (polish swatch) */
  swatch: string;
  image_url?: string;
}

export interface NailArtist {
  id: string;
  name: string;
  avatar_url: string;
  bio: string;
  is_active: boolean;
}

export type BookingStatus = "pending" | "confirmed" | "completed" | "cancelled";

export interface Booking {
  id: string;
  booking_code: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  service_id: string;
  artist_id: string;
  /** YYYY-MM-DD */
  booking_date: string;
  /** HH:mm */
  booking_time: string;
  custom_design_url?: string;
  status: BookingStatus;
  total_price: number;
  dp_amount: number;
  notes?: string;
  created_at: string;
}

export interface ScheduleSlot {
  id: string;
  artist_id: string;
  /** YYYY-MM-DD */
  date: string;
  /** HH:mm */
  time_slot: string;
  is_booked: boolean;
}

/** Slot yang diblokir pengelola (libur, full booked, dsb.) */
export interface BlockedSlot {
  id: string;
  /** "all" = berlaku untuk semua artist */
  artist_id: string;
  date: string;
  time_slot: string;
  reason?: string;
}

export interface BookingDraft {
  serviceId?: string;
  artistId?: string;
  date?: string;
  time?: string;
  name?: string;
  phone?: string;
  email?: string;
  notes?: string;
}

export interface PaymentRecord {
  id: string;
  booking_id: string;
  provider: string;
  provider_order_id: string;
  transaction_id?: string | null;
  amount: number;
  payment_type?: string | null;
  transaction_status: string;
  fraud_status?: string | null;
  snap_token?: string | null;
  redirect_url?: string | null;
  paid_at?: string | null;
  created_at: string;
  updated_at: string;
}

export type StaffRole = "owner" | "admin" | "artist";

export interface StaffUser {
  id: string;
  email: string;
  full_name: string;
  role: StaffRole;
  artist_id?: string | null;
}
