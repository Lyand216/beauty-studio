import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getServerSupabase } from "@/lib/supabase-server";
import type { Service } from "@/lib/types";

export async function PUT(req: Request) {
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

  let body: { services?: Service[] };
  try {
    body = (await req.json()) as { services?: Service[] };
  } catch {
    return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
  }

  const list = Array.isArray(body.services) ? body.services : null;
  if (!list || list.length === 0) {
    return NextResponse.json(
      { error: "Daftar layanan tidak boleh kosong." },
      { status: 400 },
    );
  }

  const payload = list.map((s, idx) => ({
    id: s.id,
    name: s.name.trim(),
    category: s.category,
    price: Math.max(0, Math.round(Number(s.price) || 0)),
    duration_minutes: Math.max(15, Math.round(Number(s.duration_minutes) || 30)),
    description: s.description ?? "",
    swatch: s.swatch || "#254EDB",
    image_url: s.image_url ?? null,
    sort_order: idx + 1,
  }));

  const { error: upsertErr } = await supabase
    .from("services")
    .upsert(payload, { onConflict: "id" });

  if (upsertErr) {
    return NextResponse.json(
      { error: "Gagal menyimpan perubahan layanan." },
      { status: 500 },
    );
  }

  const keepIds = new Set(payload.map((s) => s.id));
  const { data: existingRows } = await supabase.from("services").select("id");
  const idsToDelete = (existingRows ?? [])
    .map((r) => r.id as string)
    .filter((id) => !keepIds.has(id));

  if (idsToDelete.length > 0) {
    const { error: delErr } = await supabase
      .from("services")
      .delete()
      .in("id", idsToDelete);

    if (delErr) {
      if (delErr.code === "23503") {
        return NextResponse.json(
          {
            error:
              "Layanan ini tidak bisa dihapus karena sudah memiliki riwayat booking.",
          },
          { status: 409 },
        );
      }
      return NextResponse.json(
        { error: "Gagal menghapus layanan dari database." },
        { status: 500 },
      );
    }
  }

  return NextResponse.json({ services: payload });
}
