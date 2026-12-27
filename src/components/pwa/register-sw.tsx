"use client";

import { useEffect } from "react";

/**
 * Registers /sw.js. Skipped in development so cached build files never mix
 * with hot-reloaded ones; test it with `npm run build && npm start`.
 */
export function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch((error) => console.error("Service worker registration failed:", error));
  }, []);
  return null;
}
