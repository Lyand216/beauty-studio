"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";

/** Silk deceleration curve (inspired by better-motion / emilkowalski) */
export const SILK_EASE = [0.22, 1, 0.36, 1] as const;

export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ ease: SILK_EASE }}>
      {children}
    </MotionConfig>
  );
}

export function HeroSequence({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: 0.08,
            delayChildren: 0.04,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function HeroItem({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 20 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.55, ease: SILK_EASE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function HeroPhotoReveal({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 1.05 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.85, ease: SILK_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function HeroPlateReveal({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.35, ease: SILK_EASE }}
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.985 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function ScrollReveal({
  children,
  className,
  delay = 0,
  y = 22,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.55, delay, ease: SILK_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function HoverLift({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.99 }}
      transition={{ duration: 0.22, ease: SILK_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

const MARQUEE_ITEMS = [
  { label: "Aurora Glaze", swatch: "#D9B8C4" },
  { label: "Opera French", swatch: "#ECEEF2" },
  { label: "Sculpted Pearl 3D", swatch: "#E6E2DC" },
  { label: "Almond Lift Extension", swatch: "#E7D5CB" },
  { label: "Square Glass", swatch: "#D5DFE6" },
  { label: "Bare Cuticle Care", swatch: "#EAE6DF" },
  { label: "Jl. Riau No. 21 · Bandung", swatch: "#8C2D52" },
  { label: "Selasa–Minggu 10.00–20.00", swatch: "#7C8F78" },
];

function MarqueeTrack() {
  return (
    <div className="flex shrink-0 items-center gap-10 pr-10">
      {MARQUEE_ITEMS.map((item) => (
        <div key={item.label} className="flex items-center gap-3">
          <span
            className="lacquer-dot size-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: item.swatch }}
          />
          <span className="whitespace-nowrap font-mono text-xs uppercase tracking-wider text-surface/85">
            {item.label}
          </span>
        </div>
      ))}
    </div>
  );
}

export function StudioMarquee() {
  return (
    <div
      aria-hidden="true"
      className="w-full overflow-hidden border-b border-line bg-navy py-3.5 text-surface"
    >
      <motion.div
        className="flex w-max"
        animate={{ x: ["0%", "-50%"] }}
        transition={{
          repeat: Infinity,
          ease: "linear",
          duration: 26,
        }}
      >
        <MarqueeTrack />
        <MarqueeTrack />
      </motion.div>
    </div>
  );
}

export interface TestimonialItem {
  quote: string;
  name: string;
  meta: string;
}

export function TestimonialCarousel({
  items,
}: {
  items: readonly TestimonialItem[];
}) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [paused, setPaused] = useState(false);

  const count = items.length;

  useEffect(() => {
    if (paused || count <= 1) return;
    const timer = window.setInterval(() => {
      setDirection(1);
      setIndex((prev) => (prev + 1) % count);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [paused, count]);

  function step(delta: number) {
    setDirection(delta >= 0 ? 1 : -1);
    setIndex((prev) => (prev + delta + count) % count);
  }

  const visible = [
    items[index % count],
    items[(index + 1) % count],
    items[(index + 2) % count],
  ];

  return (
    <div
      className="mt-10"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="overflow-hidden">
        <AnimatePresence mode="wait" initial={false}>
          <motion.ul
            key={index}
            initial={{ opacity: 0, x: direction * 48 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -48 }}
            transition={{ duration: 0.45, ease: SILK_EASE }}
            className="grid gap-6 md:grid-cols-3"
          >
            {visible.map((t, i) => (
              <li
                key={`${t.name}-${i}`}
                className={`${
                  i > 0 ? "hidden md:flex" : "flex"
                } min-h-48 flex-col justify-between rounded-2xl border border-line bg-surface p-6 transition-colors duration-200 hover:border-cobalt/50 sm:min-h-52 sm:p-7`}
              >
                <blockquote className="text-pretty text-base leading-relaxed text-navy/85">
                  “{t.quote}”
                </blockquote>
                <div className="mt-8 flex items-center justify-between border-t border-line/70 pt-4 text-xs">
                  <span className="font-semibold text-navy">{t.name}</span>
                  <span className="font-mono text-navy/50">{t.meta}</span>
                </div>
              </li>
            ))}
          </motion.ul>
        </AnimatePresence>
      </div>

      {/* Controls & progress dots */}
      <div className="mt-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-1.5" role="tablist" aria-label="Pilih testimoni">
          {items.map((item, i) => {
            const active = i === index;
            return (
              <button
                key={item.name}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Testimoni ${item.name}`}
                onClick={() => {
                  setDirection(i >= index ? 1 : -1);
                  setIndex(i);
                }}
                className={`h-2 rounded-full transition-all duration-300 ${
                  active ? "w-7 bg-cobalt" : "w-2 bg-line hover:bg-navy/35"
                }`}
              />
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label="Testimoni sebelumnya"
            className="inline-flex size-10 items-center justify-center rounded-full border border-line bg-surface text-navy transition-colors hover:border-cobalt hover:text-cobalt"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => step(1)}
            aria-label="Testimoni berikutnya"
            className="inline-flex size-10 items-center justify-center rounded-full border border-line bg-surface text-navy transition-colors hover:border-cobalt hover:text-cobalt"
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
