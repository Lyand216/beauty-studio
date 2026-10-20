# Beauty Studio — Web Booking & Katalog Nail Art

Aplikasi web reservasi mandiri + katalog digital untuk studio nail art.
Dibangun dengan **Next.js 16 (App Router)**, **Tailwind CSS v4**, dan **Lucide React**.
Seluruh data demo (booking, slot, layanan yang diedit) disimpan di
`localStorage` browser — tanpa backend.

## Menjalankan

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # verifikasi production build
```

## Halaman

| Rute | Fungsi |
|---|---|
| `/` | Landing: hero, promo aktif, layanan utama, stilis, testimoni, lokasi & jam |
| `/katalog` | Katalog portofolio + filter kategori (3D Art, Gel Polish, French, Extension, Express) |
| `/booking` | Wizard 5 langkah: layanan → stilis → tanggal & slot → data diri + upload referensi → ringkasan + DP 40% + QRIS dummy + tombol WhatsApp |
| `/status` | Cek status booking lewat kode booking (contoh `MNK-8F32`) atau nomor WhatsApp |
| `/admin` | Dashboard pengelola (kode demo: `beauty2026`): statistik harian, ubah status booking, blokir slot, CRUD layanan, reset data demo |

## Data model (`lib/types.ts`)

- `Services` — id, name, category, price, duration_minutes, description, swatch, image_url
- `NailArtists` — id, name, avatar_url, bio, is_active
- `Bookings` — id, booking_code, customer_name/phone/email, service_id, artist_id, booking_date, booking_time, custom_design_url, status (`pending|confirmed|completed|cancelled`), total_price, dp_amount, notes, created_at
- `ScheduleSlots` — id, artist_id, date, time_slot, is_booked (deret dari `lib/slots.ts`)

Mock data awal ada di `lib/data.ts`; snapshot/disk storage di `lib/store.ts`
(dibaca lewat `useSyncExternalStore`, tanpa state + effect).

## Catatan demo

- Ketersediaan slot bersifat **deterministik** (hash `artist|date|time`):
  konsisten antar render, tanpa bentrok dengan booking yang dibuat sendiri.
- QRIS pada halaman konfirmasi adalah placeholder SVG deterministik —
  produksi harus memakai payload QRIS asli dari PSP.
- Tombol "Konfirmasi via WhatsApp" membuka `wa.me` dengan pesan terformat.
- Pratinjau upload referensi hanya hidup selama sesi (blob URL).
