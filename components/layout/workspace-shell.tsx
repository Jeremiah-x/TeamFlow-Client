"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { Building2, CheckCircle2, Plus } from "lucide-react";
import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { DashboardSkeleton } from "@/components/feedback/loading-skeleton";
import { ErrorState } from "@/components/feedback/error-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { CreateOrganizationDialog } from "@/features/organizations/components/create-organization-dialog";
import { useOrganizationContext } from "@/features/organizations/hooks/use-organization-context";
import { getErrorMessage, isApiError } from "@/lib/api/errors";

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isLoading: isAuthLoading, isAuthenticated } = useAuth();
  const {
    organizations,
    activeOrganization,
    isLoadingOrganizations,
    organizationsError,
    needsOnboarding,
    needsOrgSelection,
    switchOrganization,
    refetchOrganizations,
  } = useOrganizationContext();

  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [createDialogOpen, setCreateDialogOpen] = React.useState(false);

  const isOnboardingRoute = pathname === "/app/onboarding";
  const isPersonalSettingsRoute =
    pathname === "/app/settings/profile" ||
    pathname === "/app/settings/security";

  React.useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      const next = pathname && pathname !== "/app" ? `?next=${encodeURIComponent(pathname)}` : "";
      router.replace(`/login${next}`);
    }
  }, [isAuthLoading, isAuthenticated, pathname, router]);

  React.useEffect(() => {
    if (
      isAuthenticated &&
      needsOnboarding &&
      !isOnboardingRoute &&
      !isPersonalSettingsRoute
    ) {
      router.replace("/app/onboarding");
    }
  }, [
    isAuthenticated,
    needsOnboarding,
    isOnboardingRoute,
    isPersonalSettingsRoute,
    router,
  ]);

  if (isAuthLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#F5F8FC] p-6 sm:p-10">
        <div className="mx-auto max-w-6xl">
          <DashboardSkeleton />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#F5F8FC]">
      <AppSidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader onOpenMobileMenu={() => setMobileOpen(true)} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            {isLoadingOrganizations ? (
              <DashboardSkeleton />
            ) : organizationsError ? (
              <ErrorState
                message={getErrorMessage(organizationsError)}
                status={
                  isApiError(organizationsError)
                    ? organizationsError.status
                    : undefined
                }
                onRetry={() => void refetchOrganizations()}
              />
            ) : needsOrgSelection && !isPersonalSettingsRoute && !isOnboardingRoute ? (
              <div className="mx-auto max-w-xl py-8">
                <Card>
                  <CardHeader>
                    <div>
                      <CardTitle>Select a workspace</CardTitle>
                      <CardDescription>
                        Choose which organization you want to work in. You can
                        switch workspaces at any time from the sidebar.
                      </CardDescription>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {organizations.map((org) => (
                      <button
                        key={org.id}
                        type="button"
                        onClick={() => void switchOrganization(org.id)}
                        className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#E4EAF2] bg-white p-4 text-left transition-colors hover:border-[#0091FF] hover:bg-[#EAF5FF]/40 cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EAF5FF] text-[#0091FF]">
                            <Building2 className="h-5 w-5" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#113264]">
                              {org.name}
                            </p>
                            <p className="truncate text-xs text-[#718096]">
                              /{org.slug}
                            </p>
                          </div>
                        </div>
                        <CheckCircle2 className="h-4 w-4 text-[#0091FF] shrink-0" />
                      </button>
                    ))}

                    <div className="pt-2">
                      <Button
                        variant="secondary"
                        className="w-full"
                        onClick={() => setCreateDialogOpen(true)}
                      >
                        <Plus className="h-4 w-4" />
                        Create new workspace
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                <CreateOrganizationDialog
                  open={createDialogOpen}
                  onOpenChange={setCreateDialogOpen}
                  onCreated={async (created) => {
                    await refetchOrganizations();
                    await switchOrganization(created.id);
                  }}
                />
              </div>
            ) : !activeOrganization &&
              !isOnboardingRoute &&
              !isPersonalSettingsRoute ? (
              <DashboardSkeleton />
            ) : (
              children
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
