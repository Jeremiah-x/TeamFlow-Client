"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CheckSquare,
  Clock,
  Folder,
  Home,
  LogOut,
  Mail,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Users,
  X,
} from "lucide-react";
import { TeamFlowLogo } from "@/components/layout/teamflow-logo";
import { WorkspaceSwitcher } from "@/components/layout/workspace-switcher";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { useOrganizationContext } from "@/features/organizations/hooks/use-organization-context";
import { cn } from "@/lib/utils/cn";

interface NavItem {
  label: string;
  href: string;
  icon: typeof Home;
  exact?: boolean;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/app", icon: Home, exact: true },
  { label: "Projects", href: "/app/projects", icon: Folder },
  { label: "Tasks", href: "/app/tasks", icon: CheckSquare },
  { label: "Activity", href: "/app/activity", icon: Clock },
  { label: "Members", href: "/app/members", icon: Users },
  {
    label: "Invitations",
    href: "/app/invitations",
    icon: Mail,
    adminOnly: true,
  },
  { label: "Settings", href: "/app/settings", icon: Settings },
];

interface AppSidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function AppSidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: AppSidebarProps) {
  const pathname = usePathname();
  const { logout } = useAuth();
  const { permissions, activeOrganization } = useOrganizationContext();

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.adminOnly || permissions.canManageInvitations
  );

  const renderSidebarBody = (isMobile: boolean) => {
    const isCompact = !isMobile && collapsed;

    return (
      <div className="flex h-full flex-col bg-[#113264] text-white">
        <div
          className={cn(
            "flex h-16 items-center justify-between px-4",
            isCompact && "justify-center px-2"
          )}
        >
          <Link
            href="/app"
            onClick={onCloseMobile}
            className="focus-visible:outline-white rounded-lg"
          >
            <TeamFlowLogo compact={isCompact} />
          </Link>

          {isMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="rounded-lg p-1.5 text-white/75 hover:bg-white/10 hover:text-white cursor-pointer lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="hidden lg:inline-flex rounded-lg p-1.5 text-white/65 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        <nav aria-label="Workspace navigation" className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            const disabled =
              !activeOrganization &&
              item.href !== "/app/settings" &&
              item.href !== "/app";

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onCloseMobile}
                aria-disabled={disabled || undefined}
                title={isCompact ? item.label : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-150",
                  isCompact && "justify-center px-2",
                  isActive
                    ? "bg-[#0091FF] text-white shadow-xs"
                    : "text-white/80 hover:bg-white/10 hover:text-white",
                  disabled && "opacity-50 pointer-events-none"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden />
                {!isCompact && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3 space-y-2">
          <WorkspaceSwitcher collapsed={isCompact} />

          <button
            type="button"
            onClick={() => void logout()}
            title={isCompact ? "Log Out" : undefined}
            className={cn(
              "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-white/75 transition-colors hover:bg-white/10 hover:text-white cursor-pointer",
              isCompact && "justify-center px-2"
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden />
            {!isCompact && <span>Log Out</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        className={cn(
          "hidden lg:block shrink-0 transition-[width] duration-200 border-r border-[#0C254B]",
          collapsed ? "w-[72px]" : "w-[240px]"
        )}
      >
        <div className="sticky top-0 h-screen">{renderSidebarBody(false)}</div>
      </aside>

      {/* Mobile / Tablet drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#113264]/45 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden
          />
          <aside className="relative z-10 w-[260px] max-w-[85vw] h-full shadow-2xl">
            {renderSidebarBody(true)}
          </aside>
        </div>
      )}
    </>
  );
}
