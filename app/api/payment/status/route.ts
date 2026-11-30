import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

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

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (supabaseUrl && supabaseKey && bookingStatus !== "pending") {
      const supabase = createClient(supabaseUrl, supabaseKey);
      if (bookingId) {
        await supabase
          .from("bookings")
          .update({ status: bookingStatus })
          .eq("id", bookingId);
      } else {
        await supabase
          .from("bookings")
          .update({ status: bookingStatus })
          .eq("booking_code", orderId);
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
