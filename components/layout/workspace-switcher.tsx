"use client";

import * as React from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Building2, Check, ChevronRight, Plus } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CreateOrganizationDialog } from "@/features/organizations/components/create-organization-dialog";
import { useOrganizationContext } from "@/features/organizations/hooks/use-organization-context";
import { formatRoleLabel } from "@/lib/permissions/permissions";
import { queryKeys } from "@/lib/query/query-keys";
import { cn } from "@/lib/utils/cn";

export function WorkspaceSwitcher({ collapsed = false }: { collapsed?: boolean }) {
  const queryClient = useQueryClient();
  const {
    organizations,
    activeOrganization,
    currentRole,
    switchOrganization,
    refetchOrganizations,
    isLoadingOrganizations,
  } = useOrganizationContext();

  const [open, setOpen] = React.useState(false);
  const [createOpen, setCreateOpen] = React.useState(false);

  const handleSelect = async (orgId: string) => {
    setOpen(false);
    await switchOrganization(orgId);
  };

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label="Switch organization workspace"
            className={cn(
              "w-full flex items-center gap-2.5 rounded-xl border border-white/12 bg-[#173B75]/75 px-3 py-2.5 text-left text-white transition-colors hover:bg-[#1C478C] cursor-pointer",
              collapsed && "justify-center px-2"
            )}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-[#93C5FD]">
              <Building2 className="h-4 w-4" aria-hidden />
            </span>
            {!collapsed && (
              <>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold text-white">
                    {isLoadingOrganizations
                      ? "Loading workspace..."
                      : activeOrganization?.name ?? "Select workspace"}
                  </span>
                  <span className="block truncate text-[11px] text-white/70">
                    {activeOrganization
                      ? formatRoleLabel(currentRole)
                      : `${organizations.length} workspaces`}
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-white/60" aria-hidden />
              </>
            )}
          </button>
        </PopoverTrigger>
        <PopoverContent
          side="top"
          align="start"
          className="w-64 p-1.5"
        >
          <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#718096]">
            Workspaces
          </div>
          <div className="max-h-56 overflow-y-auto space-y-0.5">
            {organizations.length === 0 ? (
              <p className="px-2.5 py-2 text-xs text-[#718096]">
                No workspaces yet.
              </p>
            ) : (
              organizations.map((org) => {
                const isActive = org.id === activeOrganization?.id;
                return (
                  <button
                    key={org.id}
                    type="button"
                    onClick={() => void handleSelect(org.id)}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors cursor-pointer",
                      isActive
                        ? "bg-[#EAF5FF] font-medium text-[#113264]"
                        : "text-[#20334D] hover:bg-[#F5F8FC]"
                    )}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{org.name}</span>
                      <span className="block truncate text-[11px] text-[#718096]">
                        /{org.slug}
                      </span>
                    </span>
                    {isActive && (
                      <Check className="h-4 w-4 shrink-0 text-[#0091FF]" aria-hidden />
                    )}
                  </button>
                );
              })
            )}
          </div>
          <div className="mt-1.5 border-t border-[#E4EAF2] pt-1.5">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setCreateOpen(true);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium text-[#0091FF] hover:bg-[#EAF5FF] transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden />
              <span>Create workspace</span>
            </button>
          </div>
        </PopoverContent>
      </Popover>

      <CreateOrganizationDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={async (created) => {
          await queryClient.invalidateQueries({
            queryKey: queryKeys.organizations,
          });
          await refetchOrganizations();
          await switchOrganization(created.id);
        }}
      />
    </>
  );
}
