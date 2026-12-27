import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/auth-form";
import { AuthLayout } from "@/components/auth/auth-layout";

export const metadata: Metadata = { title: "Choose a new password" };

// Reached from the reset email via /auth/callback, which signs the user in.
// The proxy sends visitors without a session back to /forgot-password.
export default function ResetPasswordPage() {
  return (
    <AuthLayout title="Choose a new password." subtitle="You'll use it to log in from now on.">
      <ResetPasswordForm />
    </AuthLayout>
  );
}
