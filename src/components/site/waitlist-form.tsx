"use client";

import { useActionState } from "react";
import { joinWaitlist, type WaitlistState } from "@/app/waitlist/actions";
import { guard, useResultToast } from "@/components/toast";

const initialState: WaitlistState = { status: "idle" };

// Wrapped once so network failures become toasts (see guard()).
const safeJoinWaitlist = guard(joinWaitlist);

export function WaitlistForm() {
  const [state, formAction, pending] = useActionState(safeJoinWaitlist, initialState);
  useResultToast(state);

  if (state.status === "success") {
    return (
      <p role="status" className="text-lg tracking-[-0.025em] md:text-right">
        You&rsquo;re on the list. We&rsquo;ll email you when Waymark is ready.
      </p>
    );
  }

  return (
    <form action={formAction} noValidate className="w-full md:w-auto">
      <div className="flex flex-col gap-2 min-[420px]:flex-row">
        <label htmlFor="waitlist-email" className="sr-only">
          Email address
        </label>
        <input
          id="waitlist-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
          aria-invalid={state.status === "error" || undefined}
          className="h-[46px] min-w-0 flex-1 rounded-full bg-white px-5 font-[Arial,Helvetica,sans-serif] text-base tracking-normal [font-variation-settings:normal] text-ink placeholder:text-placeholder focus:ring-2 focus:ring-sage focus:outline-none md:w-[206px] md:flex-none"
        />
        <button
          type="submit"
          disabled={pending}
          className="h-[46px] shrink-0 rounded-full bg-paper px-6 font-[Arial,Helvetica,sans-serif] text-base tracking-normal [font-variation-settings:normal] text-ink transition-opacity hover:opacity-85 disabled:opacity-60"
        >
          {pending ? "Joining…" : "Join the waitlist"}
        </button>
      </div>

      {/* Honeypot for bots. Hidden from people and assistive tech. */}
      <input
        type="text"
        name="company"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
      />

    </form>
  );
}
