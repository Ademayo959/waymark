"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useEffect } from "react";
import {
  continueWithGoogle,
  logIn,
  requestPasswordReset,
  resendConfirmation,
  signUp,
  updatePassword,
  type AuthState,
} from "@/app/auth/actions";
import { guard, toast, useResultToast } from "@/components/toast";

const initialState: AuthState = { status: "idle" };

// Wrapped once so network failures become toasts (see guard()).
const safeContinueWithGoogle = guard(continueWithGoogle);
const safeLogIn = guard(logIn);
const safeRequestPasswordReset = guard(requestPasswordReset);
const safeResendConfirmation = guard(resendConfirmation);
const safeSignUp = guard(signUp);
const safeUpdatePassword = guard(updatePassword);

// The design renders form controls in the browser's default font (Arial).
const control = "font-[Arial,Helvetica,sans-serif] tracking-normal [font-variation-settings:normal]";

function Field({
  id,
  label,
  ...input
}: { id: string; label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="mt-3">
      <label htmlFor={id} className="block text-sm leading-5 tracking-[-0.01em]">
        {label}
      </label>
      <input
        id={id}
        name={id}
        {...input}
        className={`${control} mt-[5px] h-[45px] w-full rounded-[10px] border border-[#d5d6d4] bg-white px-4 text-[15px] text-ink placeholder:text-placeholder focus:border-ink focus:outline-none`}
      />
    </div>
  );
}

const primaryButton = `${control} mt-[22px] h-10 rounded-full bg-ink px-5 text-[13.333px] text-white transition-opacity hover:opacity-85 disabled:opacity-60`;
const textLink = "text-[#0000ee] underline";

function GoogleButton({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(safeContinueWithGoogle, initialState);
  useResultToast(state);
  return (
    <form action={action} className="mt-[25px]">
      {next && <input type="hidden" name="next" value={next} />}
      <button
        type="submit"
        disabled={pending}
        className={`${control} h-10 rounded-full border border-ink px-5 text-[13.333px] text-ink transition-colors hover:bg-ink hover:text-white disabled:opacity-60`}
      >
        Continue with Google
      </button>
    </form>
  );
}

/** Confirmation that an email was sent. Stays on screen, unlike error toasts. */
function Sent({ state }: { state: AuthState }) {
  if (state.status !== "sent") return null;
  return (
    <p role="status" className="mt-4 text-sm leading-5 text-muted">
      {state.message}
    </p>
  );
}

/** Toasts once when the page was opened from an expired email link. */
function useLinkExpiredToast(failed: boolean, message: string) {
  useEffect(() => {
    if (failed) toast.error(message, { id: "link-expired" });
  }, [failed, message]);
}

/** Shown after sign-up, or when logging in before confirming. */
function CheckEmail({ email }: { email: string }) {
  const [state, action, pending] = useActionState(safeResendConfirmation, initialState);
  useResultToast(state);
  return (
    <div className="mt-[25px]">
      <p role="status" className="text-[17px] leading-6 tracking-[-0.02em]">
        Check your email. We sent a link to <strong className="font-semibold">{email}</strong> to
        confirm your account.
      </p>
      <form action={action}>
        <input type="hidden" name="email" value={email} />
        <Sent state={state} />
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? "Sending…" : "Resend email"}
        </button>
      </form>
      <p className="mt-5 text-sm leading-5 tracking-[-0.01em]">
        Confirmed already?{" "}
        <Link href="/login" className={textLink}>
          Log in
        </Link>
      </p>
    </div>
  );
}

export function SignUpForm({ google = false }: { google?: boolean }) {
  const goal = (useSearchParams().get("goal") ?? "").trim().slice(0, 200);
  const [state, action, pending] = useActionState(safeSignUp, initialState);
  useResultToast(state);

  if (state.status === "check-email") return <CheckEmail email={state.email} />;

  return (
    <>
      {google ? <GoogleButton /> : <div className="mt-[13px]" />}
      <form action={action} noValidate>
        {goal && <input type="hidden" name="goal" value={goal} />}
        <Field id="name" label="Name" type="text" autoComplete="name" placeholder="Your name" required />
        <Field id="email" label="Email" type="email" autoComplete="email" placeholder="you@example.com" required />
        <Field
          id="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          minLength={8}
          required
        />
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? "Creating account…" : "Create account"}
        </button>
      </form>
      <p className="mt-5 text-sm leading-5 tracking-[-0.01em]">
        Already have an account?{" "}
        <Link href="/login" className={textLink}>
          Log in
        </Link>
      </p>
    </>
  );
}

export function LogInForm({ google = false }: { google?: boolean }) {
  const params = useSearchParams();
  const next = params.get("next") ?? undefined;
  const [state, action, pending] = useActionState(safeLogIn, initialState);
  useResultToast(state);
  useLinkExpiredToast(
    params.get("error") === "link",
    "That link has expired or was already used. Log in, or sign up again.",
  );

  if (state.status === "check-email") return <CheckEmail email={state.email} />;

  return (
    <>
      {google ? <GoogleButton next={next} /> : <div className="mt-[13px]" />}
      <form action={action} noValidate>
        {next && <input type="hidden" name="next" value={next} />}
        <Field id="email" label="Email" type="email" autoComplete="email" placeholder="you@example.com" required />
        <Field
          id="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="Your password"
          required
        />
        <p className="mt-2 text-sm leading-5 tracking-[-0.01em]">
          <Link href="/forgot-password" className={textLink}>
            Forgot password?
          </Link>
        </p>
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? "Logging in…" : "Log in"}
        </button>
      </form>
      <p className="mt-5 text-sm leading-5 tracking-[-0.01em]">
        New to Waymark?{" "}
        <Link href="/signup" className={textLink}>
          Sign up
        </Link>
      </p>
    </>
  );
}

export function ForgotPasswordForm() {
  const linkFailed = useSearchParams().get("error") === "link";
  const [state, action, pending] = useActionState(safeRequestPasswordReset, initialState);
  useResultToast(state);
  useLinkExpiredToast(linkFailed, "That reset link has expired or was already used. Request a new one.");

  return (
    <>
      <form action={action} noValidate className="mt-[13px]">
        <Field id="email" label="Email" type="email" autoComplete="email" placeholder="you@example.com" required />
        <Sent state={state} />
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? "Sending…" : "Send reset link"}
        </button>
      </form>
      <p className="mt-5 text-sm leading-5 tracking-[-0.01em]">
        Remembered it?{" "}
        <Link href="/login" className={textLink}>
          Log in
        </Link>
      </p>
    </>
  );
}

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(safeUpdatePassword, initialState);
  useResultToast(state);

  return (
    <form action={action} noValidate className="mt-[13px]">
      <Field
        id="password"
        label="New password"
        type="password"
        autoComplete="new-password"
        placeholder="At least 8 characters"
        minLength={8}
        required
      />
      <Field
        id="confirm"
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        placeholder="Type it again"
        required
      />
      <button type="submit" disabled={pending} className={primaryButton}>
        {pending ? "Saving…" : "Save password"}
      </button>
    </form>
  );
}
