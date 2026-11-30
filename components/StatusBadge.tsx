import { cn } from "@/lib/utils";
import type { BookingStatus } from "@/lib/types";

const LABELS: Record<BookingStatus, string> = {
  pending: "Menunggu Konfirmasi",
  confirmed: "Terkonfirmasi",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

const STYLES: Record<BookingStatus, string> = {
  pending: "border-plum/30 bg-plum-soft text-plum",
  confirmed: "border-cobalt/30 bg-cobalt/10 text-cobalt",
  completed: "border-navy/20 bg-navy text-surface",
  cancelled: "border-line bg-porcelain text-navy/50",
};

export function StatusBadge({
  status,
  className,
}: {
  status: BookingStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
        STYLES[status],
        className,
      )}
    >
      {LABELS[status]}
    </span>
  );
}

export { LABELS as STATUS_LABELS };
