"use client";

import { useStore } from "@/components/store-provider";
import { GiftIcon } from "@/components/icons";

export function Toast() {
  const { toast } = useStore();
  if (!toast) return null;

  return (
    <div className="toast" role="status" aria-live="polite">
      <GiftIcon className="toast-icon" />
      <span>{toast}</span>
    </div>
  );
}
