import type { Booking, NailArtist, Service } from "./types";

export const SERVICES: Service[] = [
  {
    id: "svc-aurora-glaze",
    name: "Aurora Glaze",
    category: "Gel Polish",
    price: 185000,
    duration_minutes: 75,
    description: "Gel semi-permanen dengan kilau aurora yang berubah warna di bawah cahaya.",
    swatch: "#E8A598",
  },
  {
    id: "svc-blush-botanic",
    name: "Blush Botanic",
    category: "Gel Polish",
    price: 165000,
    duration_minutes: 60,
    description: "Nude pink hangat dengan aksen daun kecil di satu kuku aksen.",
    swatch: "#F3C6BC",
  },
  {
    id: "svc-opera-french",
    name: "Opera French",
    category: "French Manicure",
    price: 150000,
    duration_minutes: 60,
    description: "French klasik garis tegas di ujung kuku, finishing glossy.",
    swatch: "#FAEDCD",
  },
  {
    id: "svc-velvet-cocoa",
    name: "Velvet Cocoa",
    category: "French Manicure",
    price: 160000,
    duration_minutes: 75,
    description: "French versi hangat dengan ujung cokelat susu dan base cream.",
    swatch: "#D4A373",
  },
  {
    id: "svc-sculpted-pearl",
    name: "Sculpted Pearl",
    category: "3D Art",
    price: 285000,
    duration_minutes: 120,
    description: "Sculpting mutiara dan charm kecil, ditata asimetris di dua kuku.",
    swatch: "#F1E4D2",
  },
  {
    id: "svc-golden-thread",
    name: "Golden Thread",
    category: "3D Art",
    price: 310000,
    duration_minutes: 150,
    description: "Benang empat tangan yang dianyam manual di atas base gel tipis.",
    swatch: "#C69A5F",
  },
  {
    id: "svc-almond-lift",
    name: "Almond Lift",
    category: "Nail Extension",
    price: 375000,
    duration_minutes: 150,
    description: "Extension tip bentuk almond panjang sedang, menyatu rapi dengan kuku asli.",
    swatch: "#EED7C3",
  },
  {
    id: "svc-square-glass",
    name: "Square Glass",
    category: "Nail Extension",
    price: 350000,
    duration_minutes: 135,
    description: "Extension square pendek dengan efek kaca bening di dua kuku.",
    swatch: "#DCE4E0",
  },
  {
    id: "svc-quick-blush",
    name: "Quick Blush",
    category: "Express Manicure",
    price: 89000,
    duration_minutes: 30,
    description: "Pemolesan cepat satu warna, cocok untuk jeda makan siang.",
    swatch: "#E9BFB4",
  },
  {
    id: "svc-bare-care",
    name: "Bare Care",
    category: "Express Manicure",
    price: 75000,
    duration_minutes: 30,
    description: "Perawatan kutikula dan penguatan kuku tanpa cat, diakhiri minyak kutikula.",
    swatch: "#F6E8D8",
  },
];

export const ARTISTS: NailArtist[] = [
  {
    id: "art-larissa",
    name: "Larissa Prameswari",
    avatar_url: "",
    bio: "Lead stilist. Spesialis 3D art dan penataan charm — tangan paling sabar di studio.",
    is_active: true,
  },
  {
    id: "art-nabila",
    name: "Nabila Rahma",
    avatar_url: "",
    bio: "Stilis senior. Spesialis gel polish dan french dengan garis yang selalu lurus.",
    is_active: true,
  },
  {
    id: "art-chika",
    name: "Chika Ayu",
    avatar_url: "",
    bio: "Stilis. Andal express manicure dan perawatan kuku tanpa cat.",
    is_active: true,
  },
];

export const PROMOS = [
  {
    title: "Midweek Glow",
    detail: "Semua gel polish Rp 89.000 setiap Selasa–Kamis.",
  },
  {
    title: "Duo Bare Care",
    detail: "Dua orang satu slot express, hemat 20%. Sebut di catatan booking.",
  },
];

export const TESTIMONIALS = [
  {
    quote:
      "Slot-nya jelas, stilisnya tepat tangan. Pertama kali booking online tanpa deg-degan.",
    name: "Salsa",
    meta: "pelanggan sejak 2024",
  },
  {
    quote:
      "Unggah screenshot referensi, pas datang udah disiapin. Charm-nya persis di gambar.",
    name: "Ribka",
    meta: "kuku acara wisuda",
  },
  {
    quote:
      "Bare Care 30 menit pas banget buat jeda kerja. Kuku rasanya ada yang ngurus.",
    name: "Anisa",
    meta: "langganan express",
  },
];

/** Kredensial demo login stilis (mock — produksi: auth server-side) */
export const ARTIST_LOGINS = [
  { id: "art-larissa", email: "larissa@beautystudio.id", password: "larissa123" },
  { id: "art-nabila", email: "nabila@beautystudio.id", password: "nabila123" },
  { id: "art-chika", email: "chika@beautystudio.id", password: "chika123" },
] as const;

export type ArtistLogin = (typeof ARTIST_LOGINS)[number];

/** Data awal demo (dibuat relatif terhadap hari ini) — dipakai store bagai database seed */
export function seedBookings(): Booking[] {
  const day = (offset: number) => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${dd}`;
  };
  const iso = (offsetDays: number) =>
    new Date(Date.now() - offsetDays * 86400000).toISOString();

  return [
    {
      id: "bk-seed-1",
      booking_code: "MNK-8F32",
      customer_name: "Salsa Aulia",
      customer_phone: "081298765432",
      customer_email: "salsa@contoh.id",
      service_id: "svc-golden-thread",
      artist_id: "art-larissa",
      booking_date: day(1),
      booking_time: "13:00",
      status: "pending",
      total_price: 310000,
      dp_amount: 124000,
      notes: "Alergi akrilik — mohon pakai gel saja.",
      created_at: iso(1),
    },
    {
      id: "bk-seed-2",
      booking_code: "MNK-4K71",
      customer_name: "Ribka Tan",
      customer_phone: "081277788990",
      customer_email: "ribka@contoh.id",
      service_id: "svc-sculpted-pearl",
      artist_id: "art-larissa",
      booking_date: day(2),
      booking_time: "10:00",
      status: "confirmed",
      total_price: 285000,
      dp_amount: 114000,
      created_at: iso(2),
    },
    {
      id: "bk-seed-3",
      booking_code: "MNK-2B05",
      customer_name: "Anisa Rahmadani",
      customer_phone: "081281231234",
      customer_email: "anisa@contoh.id",
      service_id: "svc-quick-blush",
      artist_id: "art-chika",
      booking_date: day(1),
      booking_time: "12:00",
      status: "confirmed",
      total_price: 89000,
      dp_amount: 35600,
      created_at: iso(0),
    },
    {
      id: "bk-seed-4",
      booking_code: "MNK-9D18",
      customer_name: "Maya Putri",
      customer_phone: "081355566778",
      customer_email: "maya@contoh.id",
      service_id: "svc-almond-lift",
      artist_id: "art-nabila",
      booking_date: day(-2),
      booking_time: "15:00",
      status: "completed",
      total_price: 375000,
      dp_amount: 150000,
      created_at: iso(4),
    },
    {
      id: "bk-seed-5",
      booking_code: "MNK-1A44",
      customer_name: "Dewi Angka",
      customer_phone: "081211119999",
      customer_email: "dewi@contoh.id",
      service_id: "svc-opera-french",
      artist_id: "art-nabila",
      booking_date: day(0),
      booking_time: "16:00",
      status: "cancelled",
      total_price: 150000,
      dp_amount: 60000,
      created_at: iso(3),
    },
  ];
}
