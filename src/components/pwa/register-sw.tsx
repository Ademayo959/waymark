"use client";

import { useEffect } from "react";
import { captureInstallPrompt } from "./install-store";

// Start listening for Chrome's install event as soon as this bundle loads.
captureInstallPrompt();

/** Registers /sw.js (offline page, caching and push notifications). */
export function RegisterServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch((error) => console.error("Service worker registration failed:", error));
  }, []);
  return null;
}
