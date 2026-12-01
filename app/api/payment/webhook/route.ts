import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase-server";
import type { Booking } from "@/lib/types";

interface MidtransNotification {
  order_id: string;
  status_code: string;
  gross_amount: string;
  signature_key: string;
  transaction_status: string;
  transaction_id?: string;
  payment_type?: string;
  fraud_status?: string;
}

function safeHexEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a.toLowerCase(), "utf8");
  const bufB = Buffer.from(b.toLowerCase(), "utf8");
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}

export async function POST(req: Request) {
  const signingKey =
    process.env.MIDTRANS_SIGNATURE_KEY || process.env.MIDTRANS_SERVER_KEY;
  if (!signingKey) {
    return NextResponse.json({ error: "Missing signing key" }, { status: 500 });
  }

  let body: MidtransNotification;
  try {
    body = (await req.json()) as MidtransNotification;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (
    !body.order_id ||
    !body.status_code ||
    !body.gross_amount ||
    !body.signature_key
  ) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const expectedSig = createHash("sha512")
    .update(`${body.order_id}${body.status_code}${body.gross_amount}${signingKey}`)
    .digest("hex");

  if (!safeHexEqual(expectedSig, body.signature_key)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 403 });
  }

  let nextStatus: "pending" | "confirmed" | "cancelled" = "pending";
  if (body.transaction_status === "capture") {
    nextStatus = body.fraud_status === "accept" ? "confirmed" : "pending";
  } else if (body.transaction_status === "settlement") {
    nextStatus = "confirmed";
  } else if (
    body.transaction_status === "cancel" ||
    body.transaction_status === "deny" ||
    body.transaction_status === "expire"
  ) {
    nextStatus = "cancelled";
  }

  const supabase = getServerSupabase();
  if (supabase) {
    const { data: bookingRow } = await supabase
      .from("bookings")
      .select("id, status, dp_amount")
      .eq("booking_code", body.order_id)
      .maybeSingle();

    const booking = bookingRow as Pick<
      Booking,
      "id" | "status" | "dp_amount"
    > | null;

    if (booking) {
      const notifiedAmount = Math.round(Number(body.gross_amount));
      if (
        !Number.isFinite(notifiedAmount) ||
        notifiedAmount !== booking.dp_amount
      ) {
        return NextResponse.json(
          { error: "Gross amount mismatch" },
          { status: 400 },
        );
      }

      try {
        const { error: payErr } = await supabase.from("payments").upsert(
          {
            id: `pay-${booking.id}`,
            booking_id: booking.id,
            provider: "midtrans",
            provider_order_id: body.order_id,
            transaction_id: body.transaction_id ?? null,
            amount: notifiedAmount,
            payment_type: body.payment_type ?? null,
            transaction_status: body.transaction_status,
            fraud_status: body.fraud_status ?? null,
            raw_payload: body,
            paid_at:
              nextStatus === "confirmed" ? new Date().toISOString() : null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "provider_order_id" },
        );
        if (payErr) {
          console.warn("[payments] webhook upsert skipped:", payErr.message);
        }
      } catch (payEx) {
        console.warn("[payments] webhook upsert exception:", payEx);
      }

      // Idempotency guard: never overwrite completed bookings or revert confirmed to pending
      const shouldUpdateBooking =
        booking.status !== "completed" &&
        !(booking.status === "confirmed" && nextStatus === "pending");

      if (shouldUpdateBooking && booking.status !== nextStatus) {
        await supabase
          .from("bookings")
          .update({ status: nextStatus })
          .eq("id", booking.id);
      }
    }
  }

  return NextResponse.json({ ok: true, status: nextStatus });
}
