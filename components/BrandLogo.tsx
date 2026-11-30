import { cn } from "@/lib/utils";

/**
 * Bespoke Nail Art Atelier mark:
 * Sculptural almond/arch nail silhouette in Velvet Mulberry Lacquer
 * with Silk Pearl French tip, glossy highlight, and pearl accent.
 */
export function BrandLogo({
  className,
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={cn("size-8 shrink-0", className)}
    >
      {/* Outer sculptural ceramic frame */}
      <rect
        x="1"
        y="1"
        width="34"
        height="34"
        rx="10"
        fill={inverted ? "#2E252B" : "#1F191D"}
        stroke={inverted ? "rgba(255,255,255,0.16)" : "#1F191D"}
        strokeWidth="1.5"
      />
      {/* Sculpted nail arch silhouette in Velvet Mulberry */}
      <path
        d="M18 6.5C13.6 6.5 11.2 10.6 11.2 16.5V24.5C11.2 27.3 13.5 29.5 16.3 29.5H19.7C22.5 29.5 24.8 27.3 24.8 24.5V16.5C24.8 10.6 22.4 6.5 18 6.5Z"
        fill="#8C2D52"
      />
      {/* Silk Pearl French glazed tip arc */}
      <path
        d="M12.2 13.2C13.7 11.4 15.7 10.5 18 10.5C20.3 10.5 22.3 11.4 23.8 13.2C23.1 9.2 21.1 6.5 18 6.5C14.9 6.5 12.9 9.2 12.2 13.2Z"
        fill="#FBF9FA"
      />
      {/* Glossy lacquer highlight stroke */}
      <path
        d="M14.3 15.5V23.2"
        stroke="#FFFFFF"
        strokeOpacity="0.65"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Pearl dot accent */}
      <circle cx="20.6" cy="24.2" r="1.6" fill="#F3ECF0" />
    </svg>
  );
}
