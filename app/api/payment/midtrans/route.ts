import { NextResponse } from "next/server";
import { DP_RATE } from "@/lib/format";
import { getServerSupabase } from "@/lib/supabase-server";
import type { Booking, Service } from "@/lib/types";

interface CreateTransactionBody {
  bookingId?: string;
  orderId?: string;
}

export async function POST(req: Request) {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey || serverKey.includes("your-server-key")) {
    return NextResponse.json(
      { error: "MIDTRANS_SERVER_KEY belum dikonfigurasi." },
      { status: 500 },
    );
  }

  const supabase = getServerSupabase();
  if (!supabase) {
    return NextResponse.json(
      { error: "Database Supabase belum dikonfigurasi." },
      { status: 503 },
    );
  }

  let body: CreateTransactionBody;
  try {
    body = (await req.json()) as CreateTransactionBody;
  } catch {
    return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
  }

  const requestedBookingId = body.bookingId?.trim() ?? "";
  const requestedOrderId = body.orderId?.trim() ?? "";
  if (!requestedBookingId && !requestedOrderId) {
    return NextResponse.json(
      { error: "bookingId atau orderId wajib diisi." },
      { status: 400 },
    );
  }

  const bookingQuery = requestedBookingId
    ? supabase
        .from("bookings")
        .select("*")
        .eq("id", requestedBookingId)
        .maybeSingle()
    : supabase
        .from("bookings")
        .select("*")
        .eq("booking_code", requestedOrderId)
        .maybeSingle();

  const { data: bookingRow, error: bookingErr } = await bookingQuery;
  if (bookingErr) {
    return NextResponse.json(
      { error: "Gagal memverifikasi data booking." },
      { status: 500 },
    );
  }
  if (!bookingRow) {
    return NextResponse.json(
      { error: "Booking tidak ditemukan di database." },
      { status: 404 },
    );
  }

  const booking = bookingRow as Booking;
  if (booking.status !== "pending") {
    return NextResponse.json(
      {
        error: `Booking berstatus "${booking.status}" tidak dapat dibayar lagi.`,
      },
      { status: 400 },
    );
  }

  const { data: serviceRow } = await supabase
    .from("services")
    .select("id, name, price")
    .eq("id", booking.service_id)
    .maybeSingle();

  const dbService = serviceRow as Pick<Service, "id" | "name" | "price"> | null;
  const authoritativeAmount = dbService
    ? Math.round(dbService.price * DP_RATE)
    : booking.dp_amount;

  if (authoritativeAmount <= 0) {
    return NextResponse.json(
      { error: "Nominal pembayaran tidak valid." },
      { status: 400 },
    );
  }

  const orderId = booking.booking_code;
  const serviceName = dbService?.name ?? "Nail Art Booking";
  const customerName = booking.customer_name || "Pelanggan";
  const customerEmail = booking.customer_email || undefined;
  const customerPhone = booking.customer_phone || undefined;

  const isProd = process.env.MIDTRANS_IS_PRODUCTION === "true";
  const snapEndpoint = isProd
    ? "https://app.midtrans.com/snap/v1/transactions"
    : "https://app.sandbox.midtrans.com/snap/v1/transactions";

  const authHeader = Buffer.from(`${serverKey}:`).toString("base64");

  const payload = {
    transaction_details: {
      order_id: orderId,
      gross_amount: authoritativeAmount,
    },
    item_details: [
      {
        id: "dp-booking",
        price: authoritativeAmount,
        quantity: 1,
        name: `DP 40% - ${serviceName}`.slice(0, 50),
      },
    ],
    customer_details: {
      first_name: customerName,
      email: customerEmail,
      phone: customerPhone,
    },
    enabled_payments: [
      "other_qris",
      "gopay",
      "shopeepay",
      "bca_va",
      "bni_va",
      "bri_va",
      "permata_va",
    ],
  };

  try {
    const res = await fetch(snapEndpoint, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Basic ${authHeader}`,
      },
      body: JSON.stringify(payload),
    });

    const data = (await res.json()) as {
      token?: string;
      redirect_url?: string;
      error_messages?: string[];
    };

    if (!res.ok || !data.token) {
      return NextResponse.json(
        {
          error:
            data.error_messages?.join(", ") ||
            "Gagal membuat transaksi Midtrans.",
        },
        { status: res.status || 502 },
      );
    }

    try {
      const { error: payErr } = await supabase.from("payments").upsert(
        {
          id: `pay-${booking.id}`,
          booking_id: booking.id,
          provider: "midtrans",
          provider_order_id: orderId,
          amount: authoritativeAmount,
          transaction_status: "pending",
          snap_token: data.token,
          redirect_url: data.redirect_url ?? null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "provider_order_id" },
      );
      if (payErr) {
        console.warn("[payments] upsert skipped:", payErr.message);
      }
    } catch (payEx) {
      console.warn("[payments] upsert exception:", payEx);
    }

    return NextResponse.json({
      token: data.token,
      redirect_url: data.redirect_url,
    });
  } catch (err) {
    console.error("[midtrans] create transaction error:", err);
    return NextResponse.json(
      { error: "Tidak dapat terhubung ke server Midtrans." },
      { status: 502 },
    );
  }
}
