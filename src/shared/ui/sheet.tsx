"use client";

import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";

const SHEET_PANEL_CLASS =
  "relative max-h-[80dvh] w-full overflow-y-auto rounded-t-3xl border-t border-line bg-paper-raised p-4 pb-6 shadow-[0_-4px_24px_rgba(28,27,24,0.18)]";

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

/**
 * Bottom sheet for mobile: slides up from the bottom, single elevation
 * allowed by the design system (SPEC section 7). Closes with Escape and
 * is announced as a dialog.
 */
function useEscapeCloses(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);
}

export function Sheet({ open, onClose, title, children }: SheetProps) {
  useEscapeCloses(open, onClose);

  if (!open) return null;

  return (
    <SheetPortal>
      <div
        className="absolute inset-0 bg-ink/40"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={SHEET_PANEL_CLASS}
      >
        <h2 className="font-display mb-2 text-lg font-semibold">{title}</h2>
        {children}
      </div>
    </SheetPortal>
  );
}

function SheetPortal({ children }: { children: ReactNode }) {
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center">{children}</div>,
    document.body,
  );
}
