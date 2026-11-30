"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/BrandLogo";
import { SILK_EASE } from "@/components/MotionPrimitives";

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
    <header className="sticky top-0 z-30 w-full border-b border-line bg-porcelain/95 backdrop-blur-md">
      <div className="flex h-16 w-full items-center justify-between px-5 sm:px-8 lg:px-12 xl:px-16">
        <Link
          href="/"
          className="group inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-navy transition-colors hover:text-cobalt"
          onClick={() => setOpen(false)}
        >
          <BrandLogo className="transition-transform duration-200 group-hover:scale-105" />
          <span>BEAUTY STUDIO</span>
        </Link>

        <nav aria-label="Navigasi utama" className="hidden items-center gap-2 md:flex">
          {NAV.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative rounded-full px-4 py-1.5 text-sm font-medium transition-colors duration-150",
                  active ? "text-cobalt" : "text-navy/70 hover:text-navy",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="absolute inset-0 -z-10 rounded-full bg-mist"
                  />
                )}
                {item.label}
              </Link>
            );
          })}
          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} className="ml-4">
            <Link
              href="/booking"
              className="inline-flex items-center gap-1.5 rounded-full bg-navy px-5 py-2 text-sm font-medium text-surface transition-colors duration-150 hover:bg-cobalt"
            >
              Booking Slot
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </motion.div>
        </nav>

        <button
          type="button"
          className="rounded-full border border-line bg-surface p-2 text-navy md:hidden"
          aria-label={open ? "Tutup menu" : "Buka menu"}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            aria-label="Navigasi utama"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: SILK_EASE }}
            className="border-t border-line bg-surface px-5 py-3 md:hidden"
          >
            <ul className="flex flex-col gap-1">
              {NAV.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "block rounded-xl px-3.5 py-2.5 text-sm font-medium",
                      pathname === item.href
                        ? "bg-mist text-cobalt"
                        : "text-navy/80 hover:bg-porcelain",
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li className="pt-2">
                <Link
                  href="/booking"
                  onClick={() => setOpen(false)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-full bg-cobalt px-4 py-2.5 text-sm font-semibold text-surface"
                >
                  Booking Slot
                  <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              </li>
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
