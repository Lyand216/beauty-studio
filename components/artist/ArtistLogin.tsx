"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogIn } from "lucide-react";
import { ARTIST_LOGINS } from "@/lib/data";
import { cn } from "@/lib/utils";

export const ARTIST_SESSION_KEY = "beauty.artist";

export function ArtistLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  function submit() {
    const e: Record<string, string> = {};
    if (!/^\S+@\S+\.\S+$/.test(email)) e.email = "Format email tidak valid.";
    if (!password) e.password = "Password wajib diisi.";
    setErrors(e);
    if (Object.keys(e).length > 0) return;

    const match = ARTIST_LOGINS.find(
      (l) => l.email.toLowerCase() === email.trim().toLowerCase() && l.password === password,
    );
    if (!match) {
      setErrors({ password: "Email atau password salah." });
      return;
    }
    window.sessionStorage.setItem(ARTIST_SESSION_KEY, match.id);
    router.push("/artist");
  }

  return (
    <div className="mt-8 max-w-sm rounded-3xl border border-ink/10 bg-white p-6">
      <span aria-hidden="true" className="nail-tip relative block h-14 w-9">
        <span className="absolute bottom-3 left-1.5 top-3 w-1.5 rounded-full bg-white/40" />
      </span>
      <h2 className="mt-4 text-balance font-display text-3xl">Masuk stilis</h2>
      <p className="mt-1 text-pretty text-sm text-ink/60">
        Lihat jadwal pesanan & klien yang menunggu di slot kamu.
      </p>

      <form
        className="mt-5 grid gap-3"
        onSubmit={(ev) => {
          ev.preventDefault();
          submit();
        }}
      >
        <div>
          <label htmlFor="art-email" className="block text-sm font-medium">
            Email stilis
          </label>
          <input
            id="art-email"
            type="email"
            autoComplete="email"
            className="mt-1 w-full rounded-xl border border-ink/15 bg-paper px-3 py-2.5 text-sm"
            value={email}
            onChange={(ev) => setEmail(ev.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "art-email-err" : undefined}
          />
          {errors.email && (
            <p id="art-email-err" role="alert" className="mt-1 text-xs font-medium">
              {errors.email}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="art-pass" className="block text-sm font-medium">
            Password
          </label>
          <input
            id="art-pass"
            type="password"
            autoComplete="current-password"
            className="mt-1 w-full rounded-xl border border-ink/15 bg-paper px-3 py-2.5 text-sm"
            value={password}
            onChange={(ev) => setPassword(ev.target.value)}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "art-pass-err" : undefined}
          />
          {errors.password && (
            <p id="art-pass-err" role="alert" className="mt-1 text-xs font-medium">
              {errors.password}
            </p>
          )}
        </div>
        <button
          type="submit"
          className="mt-1 inline-flex items-center justify-center gap-2 rounded-full bg-ink px-5 py-3 text-sm text-paper transition-colors duration-150 hover:bg-blush-deep"
        >
          <LogIn size={16} aria-hidden="true" />
          Masuk
        </button>
      </form>

      <div className="mt-5 rounded-xl bg-cream/60 p-3">
        <p className="font-mono text-[11px] text-ink/50">AKUN DEMO</p>
        <ul className="mt-1 space-y-0.5 font-mono text-[11px] text-ink/70">
          {ARTIST_LOGINS.map((l) => (
            <li key={l.id} className="tabular-nums">
              {l.email} / {l.password}
            </li>
          ))}
        </ul>
      </div>

      <p className={cn("mt-4 text-center text-xs text-ink/50")}>
        Salah halaman?{" "}
        <Link href="/" className="text-blush-deep underline underline-offset-4">
          Kembali ke beranda
        </Link>
      </p>
    </div>
  );
}
