"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, ShieldCheck } from "lucide-react";
import { refreshStore } from "@/lib/store";

export function AdminLoginForm() {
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
      const res = await fetch("/api/auth/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };

      if (!res.ok || !data.ok) {
        setErrors({ password: data.error || "Email atau password salah." });
        return;
      }

      await refreshStore();
      router.push("/admin");
    } catch {
      setErrors({ password: "Tidak dapat terhubung ke server autentikasi." });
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
        <div className="absolute inset-0 bg-navy/40" />
        <p className="absolute bottom-4 left-6 font-mono text-[11px] uppercase tracking-wider text-surface">
          Portal Pengelola · Beauty Studio
        </p>
      </div>

      <div className="p-6 sm:p-7">
        <h1 className="font-display text-2xl font-semibold text-navy">
          Masuk pengelola
        </h1>
        <p className="mt-1 text-pretty text-sm text-navy/65">
          Gunakan akun staf pengelola (Owner / Admin) yang terdaftar pada
          Supabase Auth.
        </p>

        <form
          className="mt-5 grid gap-3.5"
          onSubmit={(ev) => {
            ev.preventDefault();
            void submit();
          }}
        >
          <div>
            <label htmlFor="adm-email" className="block text-sm font-medium text-navy">
              Email pengelola
            </label>
            <input
              id="adm-email"
              type="email"
              autoComplete="email"
              placeholder="admin@beautystudio.id"
              className="mt-1.5 w-full rounded-xl border border-line bg-porcelain px-3.5 py-2.5 text-sm text-navy focus:border-cobalt focus:bg-surface"
              value={email}
              onChange={(ev) => setEmail(ev.target.value)}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "adm-email-err" : undefined}
            />
            {errors.email && (
              <p id="adm-email-err" role="alert" className="mt-1 text-xs font-medium text-plum">
                {errors.email}
              </p>
            )}
          </div>
          <div>
            <label htmlFor="adm-pass" className="block text-sm font-medium text-navy">
              Password
            </label>
            <input
              id="adm-pass"
              type="password"
              autoComplete="current-password"
              className="mt-1.5 w-full rounded-xl border border-line bg-porcelain px-3.5 py-2.5 text-sm text-navy focus:border-cobalt focus:bg-surface"
              value={password}
              onChange={(ev) => setPassword(ev.target.value)}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "adm-pass-err" : undefined}
            />
            {errors.password && (
              <p id="adm-pass-err" role="alert" className="mt-1 text-xs font-medium text-plum">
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
              <ShieldCheck size={16} aria-hidden="true" />
            )}
            {loading ? "Memverifikasi..." : "Masuk ke Dashboard"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-navy/55">
          Bukan pengelola?{" "}
          <Link href="/artist/login" className="font-medium text-cobalt underline underline-offset-4">
            Masuk sebagai Stilis
          </Link>{" "}
          ·{" "}
          <Link href="/" className="font-medium text-cobalt underline underline-offset-4">
            Beranda
          </Link>
        </p>
      </div>
    </div>
  );
}
