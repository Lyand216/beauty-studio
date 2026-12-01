import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  clearArtistCookie,
  getArtistSession,
  setArtistCookie,
} from "@/lib/auth";
import { getServerSupabase, hasServiceRoleKey } from "@/lib/supabase-server";

export async function GET() {
  const user = await getArtistSession();
  return NextResponse.json(
    {
      authenticated: Boolean(user),
      artistId: user?.artistId ?? null,
      user,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(req: Request) {
  let body: { email?: string; password?: string };
  try {
    body = (await req.json()) as { email?: string; password?: string };
  } catch {
    return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
  }

  const normalizedEmail = (body.email ?? "").trim().toLowerCase();
  const password = body.password ?? "";
  if (!/^\S+@\S+\.\S+$/.test(normalizedEmail) || !password) {
    return NextResponse.json(
      { error: "Email dan password wajib diisi dengan benar." },
      { status: 400 },
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (
    !supabaseUrl ||
    !supabaseAnon ||
    !supabaseUrl.startsWith("http") ||
    supabaseUrl.includes("your-project-id")
  ) {
    return NextResponse.json(
      { error: "Supabase Auth belum dikonfigurasi pada server." },
      { status: 503 },
    );
  }

  const authClient = createClient(supabaseUrl, supabaseAnon, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: authData, error: authErr } =
    await authClient.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

  if (authErr || !authData.user || !authData.session) {
    return NextResponse.json(
      { error: "Email atau password salah." },
      { status: 401 },
    );
  }

  const rbacClient =
    hasServiceRoleKey() && getServerSupabase()
      ? getServerSupabase()!
      : createClient(supabaseUrl, supabaseAnon, {
          auth: { persistSession: false, autoRefreshToken: false },
          global: {
            headers: {
              Authorization: `Bearer ${authData.session.access_token}`,
            },
          },
        });

  let resolvedArtistId: string | null = null;
  let fullName =
    (authData.user.user_metadata?.full_name as string | undefined) ||
    normalizedEmail.split("@")[0];

  const { data: staffRow, error: staffErr } = await rbacClient
    .from("staff_accounts")
    .select("role, artist_id, full_name, is_active")
    .ilike("email", normalizedEmail)
    .maybeSingle();

  if (!staffErr && staffRow) {
    if (!staffRow.is_active) {
      return NextResponse.json(
        { error: "Akun stilis sedang dinonaktifkan." },
        { status: 403 },
      );
    }
    if (staffRow.role === "artist" && staffRow.artist_id) {
      resolvedArtistId = staffRow.artist_id as string;
      fullName = (staffRow.full_name as string) || fullName;
    }
  } else {
    const { data: artistRow } = await rbacClient
      .from("artists")
      .select("id, name, is_active")
      .ilike("email", normalizedEmail)
      .maybeSingle();

    if (artistRow) {
      if (!artistRow.is_active) {
        return NextResponse.json(
          { error: "Akun stilis sedang tidak aktif." },
          { status: 403 },
        );
      }
      resolvedArtistId = artistRow.id as string;
      fullName = (artistRow.name as string) || fullName;
    }
  }

  if (!resolvedArtistId) {
    return NextResponse.json(
      { error: "Akun ini tidak terdaftar sebagai stilis aktif." },
      { status: 403 },
    );
  }

  const sessionUser = {
    sub: authData.user.id,
    email: normalizedEmail,
    name: fullName,
    artistId: resolvedArtistId,
  };

  await setArtistCookie(sessionUser);
  return NextResponse.json({
    ok: true,
    artistId: resolvedArtistId,
    user: sessionUser,
  });
}

export async function DELETE() {
  await clearArtistCookie();
  return NextResponse.json({ ok: true });
}
