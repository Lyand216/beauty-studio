import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  clearAdminCookie,
  getAdminSession,
  setAdminCookie,
} from "@/lib/auth";
import { getServerSupabase, hasServiceRoleKey } from "@/lib/supabase-server";

export async function GET() {
  const user = await getAdminSession();
  return NextResponse.json(
    { authenticated: Boolean(user), user },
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
      { error: "Email dan password wajib diisi." },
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

  let role: "owner" | "admin" | null = null;
  let fullName =
    (authData.user.user_metadata?.full_name as string | undefined) ||
    normalizedEmail.split("@")[0];

  const { data: staffRow, error: staffErr } = await rbacClient
    .from("staff_accounts")
    .select("role, full_name, is_active")
    .ilike("email", normalizedEmail)
    .maybeSingle();

  if (!staffErr && staffRow) {
    if (!staffRow.is_active) {
      return NextResponse.json(
        { error: "Akun pengelola sedang dinonaktifkan." },
        { status: 403 },
      );
    }
    if (staffRow.role === "owner" || staffRow.role === "admin") {
      role = staffRow.role;
      fullName = (staffRow.full_name as string) || fullName;
    }
  } else {
    const metaRole = authData.user.app_metadata?.role;
    if (metaRole === "owner" || metaRole === "admin") {
      role = metaRole;
    }
  }

  if (!role) {
    return NextResponse.json(
      { error: "Akun ini tidak memiliki hak akses pengelola/admin." },
      { status: 403 },
    );
  }

  const sessionUser = {
    sub: authData.user.id,
    email: normalizedEmail,
    name: fullName,
    role,
  };

  await setAdminCookie(sessionUser);
  return NextResponse.json({ ok: true, user: sessionUser });
}

export async function DELETE() {
  await clearAdminCookie();
  return NextResponse.json({ ok: true });
}
