"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, Shield, User } from "lucide-react";
import { cn } from "@/lib/utils/cn";

const SETTINGS_TABS = [
  {
    label: "Profile",
    href: "/app/settings/profile",
    icon: User,
  },
  {
    label: "Security",
    href: "/app/settings/security",
    icon: Shield,
  },
  {
    label: "Organization",
    href: "/app/settings/organization",
    icon: Building2,
  },
];

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#113264]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[#718096]">
          Manage your personal profile, account password, and active workspace
          configuration.
        </p>
      </div>

      <nav
        aria-label="Settings sections"
        className="flex items-center gap-4 border-b border-[#E4EAF2] overflow-x-auto"
      >
        {SETTINGS_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "inline-flex items-center gap-2 whitespace-nowrap border-b-2 pb-2.5 pt-1 text-sm font-medium transition-colors",
                active
                  ? "border-[#0091FF] text-[#113264]"
                  : "border-transparent text-[#718096] hover:text-[#113264]"
              )}
            >
              <Icon className="h-4 w-4" aria-hidden />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>

      <div>{children}</div>
    </div>
  );
}
