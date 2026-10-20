"use client";

import { useEffect, useRef } from "react";

interface Props {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
}

/** Dialog destruktif — pakai <dialog> bawaan (reset otomatis fokus & Escape) */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  onConfirm,
  onClose,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open) dialog.showModal();
    else dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="confirm-title"
      className="mx-auto mt-[20vh] max-w-sm rounded-2xl border border-ink/15 bg-paper p-0 backdrop:bg-ink/40"
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="p-5">
        <h2 id="confirm-title" className="text-sm font-semibold">
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-pretty text-xs text-ink/60">{description}</p>
        )}
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-ink/15 px-4 py-2 text-sm hover:bg-cream"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-full bg-blush-deep px-4 py-2 text-sm text-paper hover:bg-blush"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
