import type { Metadata } from "next";
import { Suspense } from "react";
import { Sidebar } from "@/components/dashboard/sidebar";
import { TimezoneSync } from "@/components/dashboard/timezone-sync";
import { RemindersPrompt } from "@/components/pwa/reminders";
import { getViewer } from "@/lib/goals";
import { vapidPublicKey } from "@/lib/push";
import { signOut } from "./actions";

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s | Waymark" },
  robots: { index: false },
};

async function SidebarFooter() {
  const viewer = await getViewer();
  if (viewer.mode === "demo") {
    return <p className="text-[13px] tracking-[-0.01em] text-muted">Sample data</p>;
  }
  return (
    <form action={signOut}>
      <p className="truncate text-[13px] tracking-[-0.01em] text-muted" title={viewer.email}>
        {viewer.email}
      </p>
      <button type="submit" className="mt-1 text-[13px] tracking-[-0.01em] underline underline-offset-2">
        Log out
      </button>
    </form>
  );
}

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <div className="min-h-screen bg-paper">
      <TimezoneSync />
      <RemindersPrompt vapidKey={vapidPublicKey()} />
      <Sidebar
        footer={
          <Suspense fallback={null}>
            <SidebarFooter />
          </Suspense>
        }
      />
      <div className="md:pl-[220px]">{children}</div>
    </div>
  );
}
