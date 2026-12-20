"use client";

import { Bell, Menu, Plus } from "lucide-react";
import Link from "next/link";
import { GlobalSearchTrigger } from "@/components/layout/global-search-trigger";
import { UserMenu } from "@/components/layout/user-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useOrganizationContext } from "@/features/organizations/hooks/use-organization-context";

interface AppHeaderProps {
  onOpenMobileMenu: () => void;
}

export function AppHeader({ onOpenMobileMenu }: AppHeaderProps) {
  const { activeOrganization, permissions } = useOrganizationContext();

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-[#E4EAF2] bg-white px-4 sm:px-6 lg:px-8">
      <div className="flex flex-1 items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E4EAF2] text-[#20334D] hover:bg-[#F5F8FC] cursor-pointer lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <GlobalSearchTrigger />
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {activeOrganization && permissions.canCreateProject && (
          <Link
            href="/app/projects?new=1"
            className="hidden md:inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E4EAF2] bg-white px-3 text-xs font-medium text-[#113264] transition-colors hover:bg-[#F5F8FC]"
          >
            <Plus className="h-3.5 w-3.5 text-[#0091FF]" />
            <span>New project</span>
          </Link>
        )}

        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label="Notifications (coming soon)"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-transparent text-[#718096] transition-colors hover:bg-[#F5F8FC] hover:text-[#113264] cursor-pointer"
            >
              <Bell className="h-4.5 w-4.5" />
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-72">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[#113264]">
                Notifications
              </p>
              <span className="rounded-md bg-[#EAF5FF] px-2 py-0.5 text-[11px] font-medium text-[#0070CC]">
                Coming soon
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#718096]">
              In-app notifications are not yet enabled on the TeamFlow API.
              Task assignments, mentions, and activity alerts will appear here
              once connected.
            </p>
          </PopoverContent>
        </Popover>

        <UserMenu />
      </div>
    </header>
  );
}
