import { cn } from "@/lib/utils";
import type { BookingStatus } from "@/lib/types";

const LABELS: Record<BookingStatus, string> = {
  pending: "Menunggu Konfirmasi",
  confirmed: "Terkonfirmasi",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

const STYLES: Record<BookingStatus, string> = {
  pending: "border-camel bg-camel/15 text-camel",
  confirmed: "border-blush bg-blush/20 text-blush-deep",
  completed: "border-ink bg-ink/10 text-ink",
  cancelled: "border-ink/25 text-ink/50",
};

export function StatusBadge({ status, className }: { status: BookingStatus; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium",
        STYLES[status],
        className,
      )}
    >
      {LABELS[status]}
    </span>
  );
}

export { LABELS as STATUS_LABELS };
