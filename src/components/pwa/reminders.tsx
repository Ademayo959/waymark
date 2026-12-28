"use client";

import { useEffect, useState } from "react";
import { toast } from "@/components/toast";
import { isIos, isStandalone, pushSupported } from "./install-store";
import { Popup, popupPrimary, popupSecondary, snooze, snoozed } from "./popup";
import { disablePush, enablePush, pushEnabled } from "./push-client";

const DENIED = "Notifications are blocked. Allow them for this site in your browser settings, then try again.";

function explainFailure(result: "denied" | "failed") {
  toast.error(result === "denied" ? DENIED : "Couldn't turn on reminders. Please try again.", { id: "push" });
}

/**
 * Dashboard popup asking to turn on check-in reminders. If permission was
 * already granted (e.g. from the landing page), it subscribes silently.
 */
export function RemindersPrompt({ vapidKey }: { vapidKey: string | null }) {
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!vapidKey || !pushSupported()) return;
    if (isIos() && !isStandalone()) return; // iPhone only allows push once installed.
    if (Notification.permission === "granted") {
      void enablePush(vapidKey); // Makes sure this device is saved for this account.
      return;
    }
    if (Notification.permission === "default" && !snoozed("reminders")) {
      const timer = setTimeout(() => setShow(true), 1500);
      return () => clearTimeout(timer);
    }
  }, [vapidKey]);

  if (!show || !vapidKey) return null;

  const close = () => {
    snooze("reminders");
    setShow(false);
  };

  return (
    <Popup title="Turn on check-in reminders" label="Turn on check-in reminders" onClose={close}>
      <p className="mt-1 text-[14px] leading-5 tracking-[-0.01em] text-muted">
        We&rsquo;ll message you when it&rsquo;s time to check in, so nothing slips.
      </p>
      <div className="mt-3 flex gap-1">
        <button
          type="button"
          disabled={busy}
          className={popupPrimary}
          onClick={async () => {
            setBusy(true);
            const result = await enablePush(vapidKey);
            setBusy(false);
            setShow(false);
            if (result === "on") toast.success("Reminders on");
            else explainFailure(result);
          }}
        >
          Turn on
        </button>
        <button type="button" className={popupSecondary} onClick={close}>
          Not now
        </button>
      </div>
    </Popup>
  );
}

/** On/off switch for reminders on this device, for the Settings page. */
export function RemindersToggle({ vapidKey }: { vapidKey: string | null }) {
  const [state, setState] = useState<"loading" | "on" | "off" | "unsupported" | "ios">("loading");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!vapidKey || !pushSupported()) {
      // Runs once on mount to read browser-only state.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setState(isIos() && !isStandalone() ? "ios" : "unsupported");
      return;
    }
    pushEnabled().then((on) => setState(on ? "on" : "off"));
  }, [vapidKey]);

  if (state === "loading") return <p className="mt-3 text-[14px] text-muted">Checking…</p>;
  if (state === "ios") {
    return (
      <p className="mt-3 text-[14px] leading-5 text-muted">
        On iPhone, add Waymark to your Home Screen first (Share, then Add to Home Screen), then open it from there.
      </p>
    );
  }
  if (state === "unsupported") {
    return (
      <p className="mt-3 text-[14px] leading-5 text-muted">
        {vapidKey ? "This browser doesn't support notifications." : "Reminders aren't set up on the server yet."}
      </p>
    );
  }

  return (
    <div className="mt-4 flex items-center justify-between gap-4">
      <p className="text-[15px]">{state === "on" ? "Reminders are on for this device." : "Reminders are off for this device."}</p>
      <button
        type="button"
        role="switch"
        aria-checked={state === "on"}
        aria-label="Check-in reminders"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          if (state === "on") {
            await disablePush();
            setState("off");
          } else {
            const result = await enablePush(vapidKey!);
            if (result === "on") setState("on");
            else explainFailure(result);
          }
          setBusy(false);
        }}
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-60 ${state === "on" ? "bg-ink" : "bg-mist"}`}
      >
        <span
          className={`absolute top-1 left-1 size-5 rounded-full bg-white transition-transform ${state === "on" ? "translate-x-5" : ""}`}
        />
      </button>
    </div>
  );
}
