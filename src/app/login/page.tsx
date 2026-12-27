import type { Metadata } from "next";
import { Suspense } from "react";
import { LogInForm } from "@/components/auth/auth-form";
import { AuthLayout } from "@/components/auth/auth-layout";

export const metadata: Metadata = { title: "Log in" };

export default function LogInPage() {
  return (
    <AuthLayout title="Welcome back." subtitle="Log in to check in on your goals.">
      <Suspense>
        <LogInForm />
      </Suspense>
    </AuthLayout>
  );
}
