import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase-server";
import type { Booking } from "@/lib/types";

function mapMidtransStatus(
  transactionStatus?: string,
  fraudStatus?: string,
): "pending" | "confirmed" | "cancelled" {
  if (transactionStatus === "capture") {
    return fraudStatus === "accept" ? "confirmed" : "pending";
  }
  if (transactionStatus === "settlement") return "confirmed";
  if (
    transactionStatus === "cancel" ||
    transactionStatus === "deny" ||
    transactionStatus === "expire"
  ) {
    return "cancelled";
  }
  return "pending";
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const orderId = searchParams.get("orderId");
  const bookingId = searchParams.get("bookingId");

  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey || !orderId) {
    return NextResponse.json(
      { error: "orderId atau MIDTRANS_SERVER_KEY tidak tersedia." },
      { status: 400 },
    );
  }

  const isProd = process.env.MIDTRANS_IS_PRODUCTION === "true";
  const statusUrl = isProd
    ? `https://api.midtrans.com/v2/${encodeURIComponent(orderId)}/status`
    : `https://api.sandbox.midtrans.com/v2/${encodeURIComponent(orderId)}/status`;

  const authHeader = Buffer.from(`${serverKey}:`).toString("base64");

  try {
    const res = await fetch(statusUrl, {
      headers: {
        Accept: "application/json",
        Authorization: `Basic ${authHeader}`,
      },
      cache: "no-store",
    });

    const data = (await res.json()) as {
      transaction_status?: string;
      fraud_status?: string;
      payment_type?: string;
      transaction_id?: string;
      gross_amount?: string;
      status_code?: string;
    };

    if (!res.ok) {
      return NextResponse.json({
        transaction_status: "pending",
        booking_status: "pending",
      });
    }

    const bookingStatus = mapMidtransStatus(
      data.transaction_status,
      data.fraud_status,
    );

    const supabase = getServerSupabase();
    if (supabase) {
      const bookingQuery = bookingId
        ? supabase
            .from("bookings")
            .select("id, status, dp_amount")
            .eq("id", bookingId)
            .maybeSingle()
        : supabase
            .from("bookings")
            .select("id, status, dp_amount")
            .eq("booking_code", orderId)
            .maybeSingle();

      const { data: bookingRow } = await bookingQuery;
      const booking = bookingRow as Pick<
        Booking,
        "id" | "status" | "dp_amount"
      > | null;

      if (booking) {
        try {
          const { error: payErr } = await supabase.from("payments").upsert(
            {
              id: `pay-${booking.id}`,
              booking_id: booking.id,
              provider: "midtrans",
              provider_order_id: orderId,
              transaction_id: data.transaction_id ?? null,
              amount: Math.round(
                Number(data.gross_amount) || booking.dp_amount,
              ),
              payment_type: data.payment_type ?? null,
              transaction_status: data.transaction_status ?? "pending",
              fraud_status: data.fraud_status ?? null,
              raw_payload: data,
              paid_at:
                bookingStatus === "confirmed" ? new Date().toISOString() : null,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "provider_order_id" },
          );
          if (payErr) {
            console.warn("[payments] status upsert skipped:", payErr.message);
          }
        } catch (payEx) {
          console.warn("[payments] status upsert exception:", payEx);
        }

        const shouldUpdate =
          bookingStatus !== "pending" &&
          booking.status !== "completed" &&
          booking.status !== bookingStatus;

        if (shouldUpdate) {
          await supabase
            .from("bookings")
            .update({ status: bookingStatus })
            .eq("id", booking.id);
        }
      }
    }

    return NextResponse.json({
      transaction_status: data.transaction_status ?? "pending",
      payment_type: data.payment_type ?? null,
      booking_status: bookingStatus,
    });
  } catch (err) {
    console.error("[midtrans] status check error:", err);
    return NextResponse.json(
      { error: "Gagal mengecek status pembayaran." },
      { status: 502 },
    );
  }
}
