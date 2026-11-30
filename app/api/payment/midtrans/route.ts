import { NextResponse } from "next/server";

interface CreateTransactionBody {
  orderId: string;
  grossAmount: number;
  serviceName: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
}

export async function POST(req: Request) {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey || serverKey.includes("your-server-key")) {
    return NextResponse.json(
      { error: "MIDTRANS_SERVER_KEY belum dikonfigurasi." },
      { status: 500 },
    );
  }

  let body: CreateTransactionBody;
  try {
    body = (await req.json()) as CreateTransactionBody;
  } catch {
    return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
  }

  if (!body.orderId || !body.grossAmount || body.grossAmount <= 0) {
    return NextResponse.json(
      { error: "orderId dan grossAmount wajib diisi." },
      { status: 400 },
    );
  }

  const isProd = process.env.MIDTRANS_IS_PRODUCTION === "true";
  const snapEndpoint = isProd
    ? "https://app.midtrans.com/snap/v1/transactions"
    : "https://app.sandbox.midtrans.com/snap/v1/transactions";

  const authHeader = Buffer.from(`${serverKey}:`).toString("base64");

  const payload = {
    transaction_details: {
      order_id: body.orderId,
      gross_amount: Math.round(body.grossAmount),
    },
    item_details: [
      {
        id: "dp-booking",
        price: Math.round(body.grossAmount),
        quantity: 1,
        name: `DP 40% - ${body.serviceName}`.slice(0, 50),
      },
    ],
    customer_details: {
      first_name: body.customerName || "Pelanggan",
      email: body.customerEmail || undefined,
      phone: body.customerPhone || undefined,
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
