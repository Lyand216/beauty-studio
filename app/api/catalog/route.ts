import { NextResponse } from "next/server";
import { ARTISTS, SERVICES } from "@/lib/data";
import { getServerSupabase } from "@/lib/supabase-server";
import type { BlockedSlot, NailArtist, Service } from "@/lib/types";

export async function GET() {
  const supabase = getServerSupabase();
  if (!supabase) {
    return NextResponse.json(
      {
        mode: "local",
        services: SERVICES,
        artists: ARTISTS,
        blockedSlots: [],
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const [servicesRes, artistsRes, blockedRes] = await Promise.all([
      supabase
        .from("services")
        .select(
          "id, name, category, price, duration_minutes, description, swatch, image_url, sort_order",
        )
        .order("sort_order", { ascending: true }),
      supabase
        .from("artists")
        .select("id, name, avatar_url, bio, is_active")
        .eq("is_active", true)
        .order("created_at", { ascending: true }),
      supabase
        .from("blocked_slots")
        .select("id, artist_id, date, time_slot, reason")
        .order("date", { ascending: true }),
    ]);

    const services: Service[] =
      !servicesRes.error && servicesRes.data && servicesRes.data.length > 0
        ? (servicesRes.data as Service[])
        : SERVICES;

    const artists: NailArtist[] =
      !artistsRes.error && artistsRes.data && artistsRes.data.length > 0
        ? (artistsRes.data as NailArtist[])
        : ARTISTS;

    const blockedSlots: BlockedSlot[] =
      !blockedRes.error && blockedRes.data
        ? (blockedRes.data as BlockedSlot[])
        : [];

    return NextResponse.json(
      {
        mode: "supabase",
        services,
        artists,
        blockedSlots,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    console.error("[api/catalog] fetch error:", err);
    return NextResponse.json(
      { error: "Gagal memuat katalog dari database." },
      { status: 500 },
    );
  }
}
