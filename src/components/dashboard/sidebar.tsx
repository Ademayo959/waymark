"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { ChatIcon, GoalsIcon, HomeIcon, JourneyIcon, SettingsIcon } from "./icons";

const items = [
  { href: "/dashboard", label: "Home", Icon: HomeIcon },
  { href: "/dashboard/goals", label: "Goals", Icon: GoalsIcon },
  { href: "/dashboard/check-ins", label: "Check-ins", Icon: ChatIcon },
  { href: "/dashboard/journey", label: "Journey", Icon: JourneyIcon },
  { href: "/dashboard/settings", label: "Settings", Icon: SettingsIcon },
];

export function Sidebar({ footer }: { footer: ReactNode }) {
  const pathname = usePathname();

  return (
    <aside className="border-b border-nav-line bg-white md:fixed md:inset-y-0 md:left-0 md:flex md:w-[220px] md:flex-col md:border-r md:border-b-0">
      <div className="flex items-center justify-between px-5 py-4 md:block md:px-5 md:pt-[30px] md:pb-0">
        <Link href="/dashboard" aria-label="Waymark home">
          <Image
            src="/brand/waymark-lockup-dark.png"
            alt="Waymark"
            width={2400}
            height={494}
            preload
            className="h-[26px] w-auto md:h-[29px]"
          />
        </Link>
      </div>

      <nav aria-label="Dashboard" className="overflow-x-auto px-3 pb-3 md:mt-[42px] md:px-[18px] md:pb-0">
        <ul className="flex gap-1 md:flex-col md:gap-1">
          {items.map(({ href, label, Icon }) => {
            const active = href === "/dashboard" ? pathname === href : pathname.startsWith(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex h-11 items-center gap-3 rounded-[10px] px-4 text-[17px] tracking-[-0.02em] whitespace-nowrap transition-colors md:h-[44px] ${
                    active ? "bg-ink text-white" : "text-ink hover:bg-paper"
                  }`}
                >
                  <Icon />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="hidden px-[18px] pb-8 md:mt-auto md:block">{footer}</div>
    </aside>
  );
}
