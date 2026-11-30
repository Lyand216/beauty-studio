import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

interface MidtransNotification {
  order_id: string;
  status_code: string;
  gross_amount: string;
  signature_key: string;
  transaction_status: string;
  fraud_status?: string;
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

  const expectedSig = createHash("sha512")
    .update(`${body.order_id}${body.status_code}${body.gross_amount}${signingKey}`)
    .digest("hex");

  if (expectedSig !== body.signature_key) {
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

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (supabaseUrl && supabaseKey) {
    const supabase = createClient(supabaseUrl, supabaseKey);
    await supabase
      .from("bookings")
      .update({ status: nextStatus })
      .eq("booking_code", body.order_id);
  }

  return NextResponse.json({ ok: true, status: nextStatus });
}
