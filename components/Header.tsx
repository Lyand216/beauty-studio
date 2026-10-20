"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Beranda" },
  { href: "/katalog", label: "Katalog" },
  { href: "/booking", label: "Booking" },
  { href: "/status", label: "Cek Status" },
];

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-20 border-b border-ink/10 bg-paper/95">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="font-display text-2xl tracking-normal text-ink"
          onClick={() => setOpen(false)}
        >
          BEAUTY STUDIO
          <span aria-hidden="true" className="ml-1 inline-block size-2 rounded-full bg-blush align-middle" />
        </Link>

        <nav aria-label="Navigasi utama" className="hidden items-center gap-6 md:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "text-sm transition-colors duration-150 hover:text-blush-deep",
                pathname === item.href ? "text-blush-deep" : "text-ink/80",
              )}
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/booking"
            className="rounded-full bg-ink px-4 py-2 text-sm text-paper transition-colors duration-150 hover:bg-blush-deep"
          >
            Booking Sekarang
          </Link>
        </nav>

        <button
          type="button"
          className="rounded-full p-2 text-ink md:hidden"
          aria-label={open ? "Tutup menu" : "Buka menu"}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {open && (
        <nav
          aria-label="Navigasi utama"
          className="border-t border-ink/10 bg-paper px-4 py-3 md:hidden"
        >
          <ul className="flex flex-col gap-1">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "block rounded-lg px-3 py-2.5 text-sm",
                    pathname === item.href
                      ? "bg-cream text-ink"
                      : "text-ink/80",
                  )}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
