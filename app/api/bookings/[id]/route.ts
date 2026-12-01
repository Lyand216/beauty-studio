import { NextResponse } from "next/server";
import { getAuthenticatedArtistId, isAdminAuthenticated } from "@/lib/auth";
import { getServerSupabase } from "@/lib/supabase-server";
import type { Booking, BookingStatus } from "@/lib/types";

interface UpdateStatusBody {
  status?: BookingStatus;
  bookingCode?: string;
}

const VALID_TARGETS: BookingStatus[] = ["confirmed", "completed", "cancelled"];

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const supabase = getServerSupabase();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi." },
      { status: 503 },
    );
  }

  const { id } = await context.params;
  let body: UpdateStatusBody;
  try {
    body = (await req.json()) as UpdateStatusBody;
  } catch {
    return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
  }

  const targetStatus = body.status;
  if (!targetStatus || !VALID_TARGETS.includes(targetStatus)) {
    return NextResponse.json(
      { error: "Status target tidak valid." },
      { status: 400 },
    );
  }

  const { data: existing, error: fetchErr } = await supabase
    .from("bookings")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (fetchErr) {
    return NextResponse.json(
      { error: "Gagal membaca data booking." },
      { status: 500 },
    );
  }
  if (!existing) {
    return NextResponse.json(
      { error: "Booking tidak ditemukan." },
      { status: 404 },
    );
  }

  const booking = existing as Booking;
  const [isAdmin, artistId] = await Promise.all([
    isAdminAuthenticated(),
    getAuthenticatedArtistId(),
  ]);

  if (booking.status === "completed" || booking.status === "cancelled") {
    return NextResponse.json(
      { error: `Booking berstatus "${booking.status}" tidak dapat diubah lagi.` },
      { status: 400 },
    );
  }

  if (targetStatus === "confirmed") {
    if (booking.status !== "pending") {
      return NextResponse.json(
        { error: "Transisi status tidak valid." },
        { status: 400 },
      );
    }
    if (!isAdmin) {
      return NextResponse.json(
        { error: "Hanya admin yang dapat mengonfirmasi booking secara manual." },
        { status: 403 },
      );
    }
  } else if (targetStatus === "completed") {
    if (booking.status !== "confirmed") {
      return NextResponse.json(
        { error: "Hanya booking terkonfirmasi yang dapat ditandai selesai." },
        { status: 400 },
      );
    }
    const isAssignedArtist = Boolean(artistId && artistId === booking.artist_id);
    if (!isAdmin && !isAssignedArtist) {
      return NextResponse.json(
        { error: "Akses ditolak untuk menyelesaikan booking ini." },
        { status: 403 },
      );
    }
  } else if (targetStatus === "cancelled") {
    const isCustomerCancel =
      booking.status === "pending" &&
      typeof body.bookingCode === "string" &&
      body.bookingCode.trim().toLowerCase() ===
        booking.booking_code.toLowerCase();

    if (!isAdmin && !isCustomerCancel) {
      return NextResponse.json(
        { error: "Akses ditolak untuk membatalkan booking ini." },
        { status: 403 },
      );
    }
  }

  const { data: updated, error: updateErr } = await supabase
    .from("bookings")
    .update({ status: targetStatus })
    .eq("id", id)
    .select("*")
    .single();

  if (updateErr) {
    return NextResponse.json(
      { error: "Gagal memperbarui status booking." },
      { status: 500 },
    );
  }

  return NextResponse.json({ booking: updated as Booking });
}
