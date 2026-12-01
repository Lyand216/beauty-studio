import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { HOURS_SLOTS } from "@/lib/format";
import { getServerSupabase } from "@/lib/supabase-server";
import type { BlockedSlot } from "@/lib/types";

interface CreateBlockedBody {
  artist_id?: string;
  date?: string;
  time_slot?: string;
  reason?: string;
}

export async function POST(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json(
      { error: "Sesi admin diperlukan." },
      { status: 401 },
    );
  }

  const supabase = getServerSupabase();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi." },
      { status: 503 },
    );
  }

  let body: CreateBlockedBody;
  try {
    body = (await req.json()) as CreateBlockedBody;
  } catch {
    return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
  }

  const artistId = (body.artist_id ?? "").trim();
  const date = (body.date ?? "").trim();
  const timeSlot = (body.time_slot ?? "").trim();
  const reason = (body.reason ?? "Diblokir pengelola").trim();

  if (
    !artistId ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !HOURS_SLOTS.includes(timeSlot)
  ) {
    return NextResponse.json(
      { error: "Parameter blokir slot tidak valid." },
      { status: 400 },
    );
  }

  const row: BlockedSlot = {
    id: `blk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    artist_id: artistId,
    date,
    time_slot: timeSlot,
    reason,
  };

  const { data, error } = await supabase
    .from("blocked_slots")
    .insert(row)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json(
      { error: "Gagal memblokir slot di database." },
      { status: 500 },
    );
  }

  return NextResponse.json({ blockedSlot: data as BlockedSlot }, { status: 201 });
}

export async function DELETE(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json(
      { error: "Sesi admin diperlukan." },
      { status: 401 },
    );
  }

  const supabase = getServerSupabase();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi." },
      { status: 503 },
    );
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json(
      { error: "Parameter id wajib diisi." },
      { status: 400 },
    );
  }

  const { error } = await supabase.from("blocked_slots").delete().eq("id", id);
  if (error) {
    return NextResponse.json(
      { error: "Gagal membuka blokir slot." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
