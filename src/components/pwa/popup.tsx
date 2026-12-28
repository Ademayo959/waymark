"use client";

import Image from "next/image";
import type { ReactNode } from "react";

/** The card used for the install and notification prompts, top right. */
export function Popup({
  title,
  children,
  onClose,
  label,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  label: string;
}) {
  return (
    <div
      role="dialog"
      aria-label={label}
      className="popup-in fixed top-3 right-3 z-50 w-[min(360px,calc(100vw-24px))] rounded-[20px] bg-white p-4 text-ink shadow-[0_18px_50px_rgba(43,48,40,0.22)] ring-1 ring-ink/5 md:top-5 md:right-5"
    >
      <div className="flex items-start gap-3">
        <Image
          src="/icons/icon-192.png"
          alt=""
          width={44}
          height={44}
          className="size-11 shrink-0 rounded-[12px]"
        />
        <div className="min-w-0 flex-1">
          <p className="text-[16px] leading-5 font-semibold tracking-[-0.03em]">{title}</p>
          {children}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="-mt-1 -mr-1 flex size-8 shrink-0 items-center justify-center rounded-full text-muted hover:bg-paper hover:text-ink"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M2 2l10 10M12 2L2 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}

export const popupPrimary =
  "h-9 rounded-full bg-ink px-4 text-[14px] tracking-[-0.01em] text-white transition-opacity hover:opacity-85 disabled:opacity-60";
export const popupSecondary = "h-9 rounded-full px-3 text-[14px] tracking-[-0.01em] text-muted hover:bg-paper hover:text-ink";

const KEY = "waymark:popup-dismissed:";
const SNOOZE_MS = 7 * 86_400_000;

export function snoozed(name: string) {
  try {
    const at = Number(localStorage.getItem(KEY + name));
    return Number.isFinite(at) && Date.now() - at < SNOOZE_MS;
  } catch {
    return false;
  }
}

export function snooze(name: string) {
  try {
    localStorage.setItem(KEY + name, String(Date.now()));
  } catch {
    // Private mode: the popup just shows again next visit.
  }
}
