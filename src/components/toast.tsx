"use client";

import { unstable_rethrow } from "next/navigation";
import { useEffect } from "react";
import toast, { Toaster } from "react-hot-toast";

export { toast };

const NETWORK_ERROR = "Something went wrong. Check your connection and try again.";

/** One toaster for the whole app, styled to match Waymark. */
export function AppToaster() {
  return (
    <Toaster
      position="top-center"
      gutter={10}
      toastOptions={{
        duration: 5000,
        style: {
          background: "#2b3028",
          color: "#fff",
          borderRadius: "14px",
          padding: "10px 14px",
          fontSize: "14px",
          lineHeight: "20px",
          letterSpacing: "-0.01em",
          maxWidth: "420px",
        },
        error: { iconTheme: { primary: "#e07a5f", secondary: "#2b3028" } },
        success: { iconTheme: { primary: "#e4e8da", secondary: "#2b3028" } },
      }}
    />
  );
}

type Result = { status: string; message?: string };

/**
 * Shows an error toast each time an action returns an error.
 * `useActionState` returns a new object per submission, so repeating the same
 * mistake shows the toast again.
 */
export function useResultToast(state: Result) {
  useEffect(() => {
    if (state.status === "error" && state.message) toast.error(state.message, { id: state.message });
  }, [state]);
}

/** Shows an error toast and logs it, for failures with no action state. */
export function showError(error: unknown) {
  unstable_rethrow(error);
  console.error(error);
  toast.error(NETWORK_ERROR, { id: NETWORK_ERROR });
}

/**
 * Wraps a Server Action for `useActionState` so a network failure or an
 * unexpected server response becomes a toast instead of crashing the page.
 * Redirects still go through.
 */
export function guard<S, P>(action: (state: S, payload: P) => Promise<S>) {
  return async (state: S, payload: P): Promise<S> => {
    try {
      return await action(state, payload);
    } catch (error) {
      showError(error);
      return state;
    }
  };
}
