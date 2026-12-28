"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { toast } from "@/components/toast";
import { getInstallPrompt, isIos, isStandalone, onInstallPromptChange, promptInstall } from "./install-store";
import { Popup, popupPrimary, popupSecondary, snooze, snoozed } from "./popup";

type Step = "hidden" | "install" | "ios" | "notify";

/**
 * Top-right popup on the landing page. Offers Chrome's install dialog (or
 * Add to Home Screen steps on iPhone), then asks to allow notifications.
 */
export function InstallPopup() {
  const deferred = useSyncExternalStore(onInstallPromptChange, getInstallPrompt, () => null);
  const [step, setStep] = useState<Step>("hidden");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (snoozed("install")) return;
    // Wait a moment so the popup doesn't cover the page as it loads.
    const timer = setTimeout(() => {
      const installed = isStandalone();
      if (!installed && getInstallPrompt()) setStep("install");
      else if (!installed && isIos()) setStep("ios");
      else if ("Notification" in window && Notification.permission === "default") setStep("notify");
    }, 2500);
    // Chrome can fire its install event after the timer.
    const stop = onInstallPromptChange(() => {
      if (getInstallPrompt() && !snoozed("install") && !isStandalone()) {
        setStep((s) => (s === "hidden" || s === "notify" ? "install" : s));
      }
    });
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, []);

  const close = () => {
    snooze("install");
    setStep("hidden");
  };

  const afterInstall = () =>
    setStep("Notification" in window && Notification.permission === "default" ? "notify" : "hidden");

  if (step === "hidden") return null;

  if (step === "install") {
    return (
      <Popup title="Install Waymark" label="Install Waymark" onClose={close}>
        <p className="mt-1 text-[14px] leading-5 tracking-[-0.01em] text-muted">
          Keep your check-ins on your home screen. It opens like an app, no app store needed.
        </p>
        <div className="mt-3 flex gap-1">
          <button
            type="button"
            disabled={busy || !deferred}
            className={popupPrimary}
            onClick={async () => {
              setBusy(true);
              const installed = await promptInstall();
              setBusy(false);
              if (installed) {
                toast.success("Waymark is installed");
                afterInstall();
              }
            }}
          >
            Install
          </button>
          <button type="button" className={popupSecondary} onClick={close}>
            Not now
          </button>
        </div>
      </Popup>
    );
  }

  if (step === "ios") {
    return (
      <Popup title="Add Waymark to your Home Screen" label="Install Waymark" onClose={close}>
        <p className="mt-1 text-[14px] leading-5 tracking-[-0.01em] text-muted">
          Tap{" "}
          <svg
            className="inline-block align-[-3px]"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-label="Share"
            role="img"
          >
            <path d="M12 3v12M7 8l5-5 5 5M5 12v8h14v-8" />
          </svg>{" "}
          <strong className="font-semibold text-ink">Share</strong>, then{" "}
          <strong className="font-semibold text-ink">Add to Home Screen</strong>. On iPhone, check-in reminders only
          work once it&rsquo;s added.
        </p>
        <div className="mt-3">
          <button type="button" className={popupPrimary} onClick={close}>
            Got it
          </button>
        </div>
      </Popup>
    );
  }

  return (
    <Popup title="Get a nudge at check-in time" label="Allow notifications" onClose={close}>
      <p className="mt-1 text-[14px] leading-5 tracking-[-0.01em] text-muted">
        Waymark messages you when it&rsquo;s time to talk about a goal, like a friend checking in.
      </p>
      <div className="mt-3 flex gap-1">
        <button
          type="button"
          disabled={busy}
          className={popupPrimary}
          onClick={async () => {
            setBusy(true);
            const result = await Notification.requestPermission();
            setBusy(false);
            setStep("hidden");
            if (result === "granted") toast.success("Notifications on. Log in to get your check-ins.");
            else snooze("install");
          }}
        >
          Allow notifications
        </button>
        <button type="button" className={popupSecondary} onClick={close}>
          Not now
        </button>
      </div>
    </Popup>
  );
}
