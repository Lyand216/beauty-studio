import { NextResponse } from "next/server";
import { getAuthenticatedArtistId, isAdminAuthenticated } from "@/lib/auth";
import { ARTISTS, SERVICES } from "@/lib/data";
import { DP_RATE, HOURS_SLOTS } from "@/lib/format";
import { freeArtistsAt, isStudioOpen } from "@/lib/slots";
import { getServerSupabase } from "@/lib/supabase-server";
import type { BlockedSlot, Booking, NailArtist, Service } from "@/lib/types";

interface CreateBookingBody {
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string;
  service_id?: string;
  artist_id?: string;
  booking_date?: string;
  booking_time?: string;
  custom_design_url?: string;
  notes?: string;
}

function sanitizeBookingForPublicAvailability(b: Booking): Booking {
  return {
    id: b.id,
    booking_code: "",
    customer_name: "",
    customer_phone: "",
    customer_email: "",
    service_id: b.service_id,
    artist_id: b.artist_id,
    booking_date: b.booking_date,
    booking_time: b.booking_time,
    status: b.status,
    total_price: 0,
    dp_amount: 0,
    created_at: b.created_at,
  };
}

function generateBookingCode(): string {
  const alphabet = "0123456789ABCDEFGHJKMNPQRSTUVWXYZ";
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `MNK-${suffix}`;
}

export async function GET(req: Request) {
  const supabase = getServerSupabase();
  if (!supabase) {
    return NextResponse.json(
      { mode: "local", bookings: [] },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const { searchParams } = new URL(req.url);
  const query = searchParams.get("query")?.trim() ?? "";

  try {
    if (query) {
      const qLower = query.toLowerCase();
      const safeCode = qLower.replace(/[^a-z0-9-]/g, "");
      const digits = qLower.replace(/\D/g, "");
      if (!safeCode && !digits) {
        return NextResponse.json(
          { mode: "supabase", bookings: [] },
          { headers: { "Cache-Control": "no-store" } },
        );
      }

      const filters: string[] = [];
      if (safeCode) filters.push(`booking_code.ilike.${safeCode}`);
      if (digits) filters.push(`customer_phone.ilike.%${digits}`);

      const { data, error } = await supabase
        .from("bookings")
        .select("*")
        .or(filters.join(","))
        .order("created_at", { ascending: false });

      if (error) throw error;

      const matched = ((data ?? []) as Booking[]).filter(
        (b) =>
          b.booking_code.toLowerCase() === qLower ||
          (digits.length >= 4 &&
            b.customer_phone.replace(/\D/g, "").endsWith(digits)),
      );

      return NextResponse.json(
        { mode: "supabase", bookings: matched },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    const [isAdmin, artistId] = await Promise.all([
      isAdminAuthenticated(),
      getAuthenticatedArtistId(),
    ]);

    const { data, error } = await supabase
      .from("bookings")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    const rows = (data ?? []) as Booking[];

    const scoped = isAdmin
      ? rows
      : artistId
        ? rows.map((b) =>
            b.artist_id === artistId
              ? b
              : sanitizeBookingForPublicAvailability(b),
          )
        : rows.map(sanitizeBookingForPublicAvailability);

    return NextResponse.json(
      { mode: "supabase", bookings: scoped },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    console.error("[api/bookings] GET error:", err);
    return NextResponse.json(
      { error: "Gagal mengambil data booking." },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  const supabase = getServerSupabase();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi." },
      { status: 503 },
    );
  }

  let body: CreateBookingBody;
  try {
    body = (await req.json()) as CreateBookingBody;
  } catch {
    return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
  }

  const customerName = (body.customer_name ?? "").trim();
  const customerPhone = (body.customer_phone ?? "").replace(/\D/g, "");
  const customerEmail = (body.customer_email ?? "").trim();
  const serviceId = (body.service_id ?? "").trim();
  const requestedArtistId = (body.artist_id ?? "").trim();
  const bookingDate = (body.booking_date ?? "").trim();
  const bookingTime = (body.booking_time ?? "").trim();

  if (customerName.length < 3) {
    return NextResponse.json(
      { error: "Nama minimal 3 karakter." },
      { status: 400 },
    );
  }
  if (!/^(08|62)\d{8,11}$/.test(customerPhone)) {
    return NextResponse.json(
      { error: "Format nomor WhatsApp tidak valid (10–13 digit)." },
      { status: 400 },
    );
  }
  if (!/^\S+@\S+\.\S+$/.test(customerEmail)) {
    return NextResponse.json(
      { error: "Format email tidak valid." },
      { status: 400 },
    );
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(bookingDate) || !isStudioOpen(bookingDate)) {
    return NextResponse.json(
      { error: "Tanggal booking tidak valid atau studio tutup pada hari Senin." },
      { status: 400 },
    );
  }
  if (!HOURS_SLOTS.includes(bookingTime)) {
    return NextResponse.json(
      { error: "Jam booking tidak tersedia." },
      { status: 400 },
    );
  }

  try {
    const [servicesRes, artistsRes, dayBookingsRes, dayBlockedRes] =
      await Promise.all([
        supabase
          .from("services")
          .select(
            "id, name, category, price, duration_minutes, description, swatch, image_url",
          ),
        supabase
          .from("artists")
          .select("id, name, avatar_url, bio, is_active")
          .eq("is_active", true),
        supabase
          .from("bookings")
          .select("*")
          .eq("booking_date", bookingDate)
          .neq("status", "cancelled"),
        supabase
          .from("blocked_slots")
          .select("*")
          .eq("date", bookingDate),
      ]);

    const servicesList: Service[] =
      !servicesRes.error && servicesRes.data && servicesRes.data.length > 0
        ? (servicesRes.data as Service[])
        : SERVICES;

    const activeArtists: NailArtist[] =
      !artistsRes.error && artistsRes.data && artistsRes.data.length > 0
        ? (artistsRes.data as NailArtist[])
        : ARTISTS;

    const service = servicesList.find((s) => s.id === serviceId);
    if (!service) {
      return NextResponse.json(
        { error: "Layanan tidak ditemukan." },
        { status: 400 },
      );
    }

    const dayBookings = (dayBookingsRes.data ?? []) as Booking[];
    const dayBlocked = (dayBlockedRes.data ?? []) as BlockedSlot[];

    const freeAt = freeArtistsAt(
      bookingDate,
      bookingTime,
      dayBookings,
      dayBlocked,
      servicesList,
      service.duration_minutes,
      activeArtists,
    );

    const resolvedArtistId =
      requestedArtistId === "any" ? freeAt[0] : requestedArtistId;

    if (!resolvedArtistId || !freeAt.includes(resolvedArtistId)) {
      return NextResponse.json(
        {
          error:
            "Slot ini baru saja terisi atau durasi layanan melewati jam tutup studio. Pilih jam lain, ya.",
        },
        { status: 409 },
      );
    }

    const id = `bk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const bookingCode = generateBookingCode();
    const totalPrice = service.price;
    const dpAmount = Math.round(totalPrice * DP_RATE);
    const customDesignUrl = body.custom_design_url?.trim() || null;
    const notes = body.notes?.trim() || null;

    // Prefer atomic Postgres RPC (advisory lock + full interval check)
    const rpcRes = await supabase.rpc("create_booking_atomic", {
      p_id: id,
      p_booking_code: bookingCode,
      p_customer_name: customerName,
      p_customer_phone: customerPhone,
      p_customer_email: customerEmail,
      p_service_id: service.id,
      p_artist_id: resolvedArtistId,
      p_booking_date: bookingDate,
      p_booking_time: bookingTime,
      p_custom_design_url: customDesignUrl,
      p_notes: notes,
    });

    if (!rpcRes.error && rpcRes.data) {
      return NextResponse.json(
        { booking: rpcRes.data as Booking },
        { status: 201 },
      );
    }

    const rpcErrMsg = rpcRes.error?.message ?? "";
    const rpcErrCode = rpcRes.error?.code ?? "";
    const isSlotConflict =
      rpcErrMsg.includes("SLOT_CONFLICT") || rpcErrCode === "23505";

    if (isSlotConflict) {
      return NextResponse.json(
        { error: "Slot ini baru saja terisi. Pilih jam lain, ya." },
        { status: 409 },
      );
    }

    const isMissingRpc =
      rpcErrCode === "42883" ||
      rpcErrCode === "PGRST202" ||
      rpcErrMsg.includes("Could not find the function");

    if (!isMissingRpc && rpcRes.error) {
      throw rpcRes.error;
    }

    // Fallback direct insert when atomic RPC hasn't been applied to live DB yet
    const insertRes = await supabase
      .from("bookings")
      .insert({
        id,
        booking_code: bookingCode,
        customer_name: customerName,
        customer_phone: customerPhone,
        customer_email: customerEmail,
        service_id: service.id,
        artist_id: resolvedArtistId,
        booking_date: bookingDate,
        booking_time: bookingTime,
        custom_design_url: customDesignUrl,
        status: "pending",
        total_price: totalPrice,
        dp_amount: dpAmount,
        notes,
      })
      .select("*")
      .single();

    if (insertRes.error) {
      if (insertRes.error.code === "23505") {
        return NextResponse.json(
          { error: "Slot ini baru saja terisi. Pilih jam lain, ya." },
          { status: 409 },
        );
      }
      throw insertRes.error;
    }

    return NextResponse.json(
      { booking: insertRes.data as Booking },
      { status: 201 },
    );
  } catch (err) {
    console.error("[api/bookings] POST error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan booking ke database." },
      { status: 500 },
    );
  }
}
