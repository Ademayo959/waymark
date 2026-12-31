import type { Metadata } from "next";
import { Suspense } from "react";
import { SignUpForm } from "@/components/auth/auth-form";
import { AuthLayout } from "@/components/auth/auth-layout";

export const metadata: Metadata = { title: "Sign up" };

export default function SignUpPage() {
  return (
    <AuthLayout title="Start your path." subtitle="Create an account, then add your first goal.">
      {/* useSearchParams (the hero goal) needs a Suspense boundary. */}
      <Suspense>
        {/* Set GOOGLE_AUTH_ENABLED=true once the Google provider is on in Supabase. */}
        <SignUpForm google={process.env.GOOGLE_AUTH_ENABLED === "true"} />
      </Suspense>
    </AuthLayout>
  );
}
