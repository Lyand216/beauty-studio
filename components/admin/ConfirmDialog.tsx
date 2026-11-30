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
      className="mx-auto mt-[20vh] max-w-sm rounded-2xl border border-line bg-surface p-0 text-navy shadow-xl backdrop:bg-navy/45 backdrop:backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="p-6">
        <h2 id="confirm-title" className="font-display text-lg font-semibold">
          {title}
        </h2>
        {description && (
          <p className="mt-1.5 text-pretty text-sm text-navy/65">{description}</p>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium text-navy hover:bg-mist"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-full bg-plum px-4 py-2 text-sm font-medium text-surface hover:bg-plum/90"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
