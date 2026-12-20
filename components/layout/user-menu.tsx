"use client";

import Link from "next/link";
import { Building2, ChevronDown, LogOut, Shield, User } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/features/auth/hooks/use-auth";

export function UserMenu() {
  const { user, logout } = useAuth();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Open user menu"
          className="inline-flex items-center gap-2 rounded-full border border-[#E4EAF2] bg-white py-1 pl-1 pr-2.5 text-sm text-[#20334D] transition-colors hover:bg-[#F5F8FC] cursor-pointer"
        >
          <Avatar name={user?.full_name ?? user?.email} size="sm" tone="navy" />
          <span className="hidden sm:inline max-w-[140px] truncate font-medium text-[#113264]">
            {user?.full_name ?? "Account"}
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-[#718096]" aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>
          <p className="truncate text-sm font-semibold text-[#113264]">
            {user?.full_name ?? "TeamFlow User"}
          </p>
          <p className="truncate text-xs font-normal text-[#718096]">
            {user?.email ?? ""}
          </p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem asChild>
            <Link href="/app/settings/profile">
              <User className="h-4 w-4 text-[#718096]" />
              <span>Profile settings</span>
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/app/settings/security">
              <Shield className="h-4 w-4 text-[#718096]" />
              <span>Password &amp; security</span>
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/app/settings/organization">
              <Building2 className="h-4 w-4 text-[#718096]" />
              <span>Organization settings</span>
            </Link>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem destructive onClick={() => void logout()}>
          <LogOut className="h-4 w-4" />
          <span>Log out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
