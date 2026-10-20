"use client";

import { useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};

/** true hanya setelah hidrasi di browser — untuk membaca tanggal/lokasi saat ini */
export function useMounted(): boolean {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}
