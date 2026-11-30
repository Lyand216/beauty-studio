"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, LogIn } from "lucide-react";
import { ARTIST_LOGINS } from "@/lib/data";
import { getSupabaseClient } from "@/lib/supabase";

export const ARTIST_SESSION_KEY = "beauty.artist";

export function ArtistLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function submit() {
    const e: Record<string, string> = {};
    if (!/^\S+@\S+\.\S+$/.test(email)) e.email = "Format email tidak valid.";
    if (!password) e.password = "Password wajib diisi.";
    setErrors(e);
    if (Object.keys(e).length > 0) return;

    setLoading(true);
    try {
      const normalizedEmail = email.trim().toLowerCase();

      // 1. Coba Supabase Auth terlebih dahulu bila akun auth sudah dibuat
      const supabase = getSupabaseClient();
      if (supabase) {
        const { data } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (data.user) {
          const byEmail = ARTIST_LOGINS.find(
            (l) => l.email.toLowerCase() === normalizedEmail,
          );
          if (byEmail) {
            window.sessionStorage.setItem(ARTIST_SESSION_KEY, byEmail.id);
            router.push("/artist");
            return;
          }
        }
      }

      // 2. Fallback kredensial demo studio
      const match = ARTIST_LOGINS.find(
        (l) =>
          l.email.toLowerCase() === normalizedEmail && l.password === password,
      );
      if (!match) {
        setErrors({ password: "Email atau password salah." });
        return;
      }
      window.sessionStorage.setItem(ARTIST_SESSION_KEY, match.id);
      router.push("/artist");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md overflow-hidden rounded-3xl border border-line bg-surface shadow-sm">
      <div className="relative h-36 w-full bg-mist">
        <Image
          src="/images/studio-interior.jpg"
          alt="Interior Beauty Studio"
          fill
          sizes="448px"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-navy/35" />
        <p className="absolute bottom-4 left-6 font-mono text-[11px] uppercase tracking-wider text-surface">
          Portal Stilis · Beauty Studio
        </p>
      </div>

      <div className="p-6 sm:p-7">
        <h1 className="font-display text-2xl font-semibold text-navy">
          Masuk stilis
        </h1>
        <p className="mt-1 text-pretty text-sm text-navy/65">
          Lihat jadwal pesanan & tandai pesanan selesai langsung dari ruang
          stilis.
        </p>

        <form
          className="mt-5 grid gap-3.5"
          onSubmit={(ev) => {
            ev.preventDefault();
            void submit();
          }}
        >
          <div>
            <label htmlFor="art-email" className="block text-sm font-medium text-navy">
              Email stilis
            </label>
            <input
              id="art-email"
              type="email"
              autoComplete="email"
              className="mt-1.5 w-full rounded-xl border border-line bg-porcelain px-3.5 py-2.5 text-sm text-navy focus:border-cobalt focus:bg-surface"
              value={email}
              onChange={(ev) => setEmail(ev.target.value)}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "art-email-err" : undefined}
            />
            {errors.email && (
              <p id="art-email-err" role="alert" className="mt-1 text-xs font-medium text-plum">
                {errors.email}
              </p>
            )}
          </div>
          <div>
            <label htmlFor="art-pass" className="block text-sm font-medium text-navy">
              Password
            </label>
            <input
              id="art-pass"
              type="password"
              autoComplete="current-password"
              className="mt-1.5 w-full rounded-xl border border-line bg-porcelain px-3.5 py-2.5 text-sm text-navy focus:border-cobalt focus:bg-surface"
              value={password}
              onChange={(ev) => setPassword(ev.target.value)}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "art-pass-err" : undefined}
            />
            {errors.password && (
              <p id="art-pass-err" role="alert" className="mt-1 text-xs font-medium text-plum">
                {errors.password}
              </p>
            )}
          </div>
          <button
            type="submit"
            disabled={loading}
            className="mt-1 inline-flex items-center justify-center gap-2 rounded-full bg-cobalt px-5 py-3 text-sm font-semibold text-surface transition-colors hover:bg-cobalt-deep disabled:opacity-60"
          >
            {loading ? (
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
            ) : (
              <LogIn size={16} aria-hidden="true" />
            )}
            {loading ? "Memverifikasi..." : "Masuk"}
          </button>
        </form>

        <div className="mt-5 rounded-xl bg-mist/70 p-3.5">
          <p className="font-mono text-[10px] uppercase tracking-wider text-navy/55">
            Akun Demo
          </p>
          <ul className="mt-1.5 space-y-0.5 font-mono text-[11px] text-navy/75">
            {ARTIST_LOGINS.map((l) => (
              <li key={l.id} className="tabular-nums">
                {l.email} / {l.password}
              </li>
            ))}
          </ul>
        </div>

        <p className="mt-4 text-center text-xs text-navy/55">
          Salah halaman?{" "}
          <Link href="/" className="font-medium text-cobalt underline underline-offset-4">
            Kembali ke beranda
          </Link>
        </p>
      </div>
    </div>
  );
}
