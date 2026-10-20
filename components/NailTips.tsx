import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Signature elemen brand: kipas lima kuku press-on — tiap kuku satu
 * finishing (warna palet). Bisa diklik untuk menuju filter katalog.
 */
const TIPS = [
  { color: "#E8A598", label: "3D Art", rotate: "-rotate-12", y: "translate-y-5" },
  { color: "#F3C6BC", label: "Gel Polish", rotate: "-rotate-6", y: "translate-y-1" },
  { color: "#D4A373", label: "French", rotate: "rotate-0", y: "translate-y-0" },
  { color: "#2B2B2B", label: "Extension", rotate: "rotate-6", y: "translate-y-1" },
  { color: "#FAEDCD", label: "Express", rotate: "rotate-12", y: "translate-y-5" },
] as const;

export function NailTips({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("flex items-end justify-center", className)}
    >
      {TIPS.map((tip, i) => (
        <Link
          key={i}
          href="/katalog"
          tabIndex={-1}
          className={cn(
            "group mx-1 flex flex-col items-center transition-transform duration-200 ease-out hover:-translate-y-1",
            tip.rotate,
            tip.y,
          )}
        >
          <span
            className="nail-tip relative block h-24 w-10 shadow-sm sm:h-28 sm:w-12"
            style={{ backgroundColor: tip.color }}
          >
            {/* highlight kilau polish — oval solid, bukan gradien */}
            <span className="absolute left-1.5 top-3 bottom-3 w-1.5 rounded-full bg-white/40 sm:w-2" />
            {tip.color === "#2B2B2B" && (
              <span className="absolute inset-x-3 top-4 h-1.5 rounded-full bg-blush" />
            )}
          </span>
          <span className="mt-2 font-mono text-[10px] text-ink/60 group-hover:text-blush-deep">
            {tip.label}
          </span>
        </Link>
      ))}
    </div>
  );
}
