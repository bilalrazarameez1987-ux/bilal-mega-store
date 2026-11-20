"use client";

import { useEffect } from "react";
import { AlertIcon } from "./admin-icons";

export type ConfirmState = {
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
};

type ConfirmDialogProps = {
  state: ConfirmState;
  onClose: () => void;
};

export function ConfirmDialog({ state, onClose }: ConfirmDialogProps) {
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  return (
    <div className="admin-confirm-layer">
      <div className="admin-confirm-backdrop" onClick={onClose} aria-hidden="true" />
      <div
        className="admin-confirm-card"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="admin-confirm-title"
        aria-describedby="admin-confirm-message"
      >
        <span className={`admin-confirm-icon${state.danger ? " is-danger" : ""}`}>
          <AlertIcon className="admin-icon-large" />
        </span>
        <h2 id="admin-confirm-title">{state.title}</h2>
        <p id="admin-confirm-message">{state.message}</p>
        <div className="admin-confirm-actions">
          <button type="button" className="admin-btn admin-btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className={`admin-btn ${state.danger ? "admin-btn-danger" : "admin-btn-primary"}`}
            onClick={() => {
              state.onConfirm();
              onClose();
            }}
            autoFocus
          >
            {state.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
