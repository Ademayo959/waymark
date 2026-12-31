import type { Metadata } from "next";
import { Suspense } from "react";
import { LogInForm } from "@/components/auth/auth-form";
import { AuthLayout } from "@/components/auth/auth-layout";

export const metadata: Metadata = { title: "Log in" };

export default function LogInPage() {
  return (
    <AuthLayout title="Welcome back." subtitle="Log in to check in on your goals.">
      <Suspense>
        {/* Set GOOGLE_AUTH_ENABLED=true once the Google provider is on in Supabase. */}
        <LogInForm google={process.env.GOOGLE_AUTH_ENABLED === "true"} />
      </Suspense>
    </AuthLayout>
  );
}
