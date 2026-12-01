import type { NailArtist, Service } from "./types";

export const SERVICES: Service[] = [
  {
    id: "svc-aurora-glaze",
    name: "Aurora Glaze",
    category: "Gel Polish",
    price: 185000,
    duration_minutes: 75,
    description:
      "Gel semi-permanen dengan kilau aurora yang berubah warna di bawah cahaya.",
    swatch: "#D9B8C4",
    image_url: "/images/hero-nails.jpg",
  },
  {
    id: "svc-blush-botanic",
    name: "Blush Botanic",
    category: "Gel Polish",
    price: 165000,
    duration_minutes: 60,
    description: "Nude pink hangat dengan aksen daun kecil di satu kuku aksen.",
    swatch: "#E8C5C0",
    image_url: "/images/cat-gel-polish.jpg",
  },
  {
    id: "svc-opera-french",
    name: "Opera French",
    category: "French Manicure",
    price: 150000,
    duration_minutes: 60,
    description: "French klasik garis tegas di ujung kuku, finishing glossy.",
    swatch: "#ECEEF2",
    image_url: "/images/cat-french.jpg",
  },
  {
    id: "svc-velvet-cocoa",
    name: "Velvet Cocoa",
    category: "French Manicure",
    price: 160000,
    duration_minutes: 75,
    description: "French versi hangat dengan ujung cokelat susu dan base cream.",
    swatch: "#C8A792",
    image_url: "/images/svc-glitter-french.jpg",
  },
  {
    id: "svc-sculpted-pearl",
    name: "Sculpted Pearl",
    category: "3D Art",
    price: 285000,
    duration_minutes: 120,
    description: "Sculpting mutiara dan charm kecil, ditata asimetris di dua kuku.",
    swatch: "#E6E2DC",
    image_url: "/images/cat-3d-art.jpg",
  },
  {
    id: "svc-golden-thread",
    name: "Golden Thread",
    category: "3D Art",
    price: 310000,
    duration_minutes: 150,
    description: "Benang emas halus yang dianyam manual di atas base gel tipis.",
    swatch: "#C5A46D",
    image_url: "/images/svc-minimal-white.jpg",
  },
  {
    id: "svc-almond-lift",
    name: "Almond Lift",
    category: "Nail Extension",
    price: 375000,
    duration_minutes: 150,
    description:
      "Extension tip bentuk almond panjang sedang, menyatu rapi dengan kuku asli.",
    swatch: "#E7D5CB",
    image_url: "/images/cat-extension.jpg",
  },
  {
    id: "svc-square-glass",
    name: "Square Glass",
    category: "Nail Extension",
    price: 350000,
    duration_minutes: 135,
    description: "Extension square pendek dengan efek kaca bening di dua kuku.",
    swatch: "#D5DFE6",
    image_url: "/images/svc-square-glass.jpg",
  },
  {
    id: "svc-quick-blush",
    name: "Quick Blush",
    category: "Express Manicure",
    price: 89000,
    duration_minutes: 30,
    description: "Pemolesan cepat satu warna, cocok untuk jeda makan siang.",
    swatch: "#E3BFC4",
    image_url: "/images/svc-quick-blush.jpg",
  },
  {
    id: "svc-bare-care",
    name: "Bare Care",
    category: "Express Manicure",
    price: 75000,
    duration_minutes: 30,
    description:
      "Perawatan kutikula dan penguatan kuku tanpa cat, diakhiri minyak kutikula.",
    swatch: "#EAE6DF",
    image_url: "/images/cat-express.jpg",
  },
];

export const ARTISTS: NailArtist[] = [
  {
    id: "art-larissa",
    name: "Larissa Prameswari",
    avatar_url: "/images/artist-larissa.jpg",
    bio: "Lead stilist. Spesialis 3D art dan penataan charm — tangan paling sabar di studio.",
    is_active: true,
  },
  {
    id: "art-nabila",
    name: "Nabila Rahma",
    avatar_url: "/images/artist-nabila.jpg",
    bio: "Stilis senior. Spesialis gel polish dan french dengan garis yang selalu lurus.",
    is_active: true,
  },
  {
    id: "art-chika",
    name: "Chika Ayu",
    avatar_url: "/images/artist-chika.jpg",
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
  {
    quote:
      "Aurora Glaze-nya tahan hampir sebulan tanpa ngelupas. Cahayanya cantik banget pas kena matahari.",
    name: "Nadia",
    meta: "Aurora Glaze · Gel Polish",
  },
  {
    quote:
      "Garis Opera French Kak Nabila super rapi dan tipis. Hasilnya clean banget buat foto prewedding.",
    name: "Clarissa",
    meta: "kuku prewedding",
  },
  {
    quote:
      "Almond Lift-nya ringan, nggak terasa tebal sama sekali. Ruang studionya juga tenang dan bersih.",
    name: "Dinda",
    meta: "Nail Extension",
  },
  {
    quote:
      "Suka banget fitur pilih jam real-time. Nggak perlu tunggu admin balas chat berjam-jam.",
    name: "Keisha",
    meta: "pelanggan Bandung",
  },
];
