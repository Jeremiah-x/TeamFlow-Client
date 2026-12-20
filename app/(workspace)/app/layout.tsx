import { Suspense } from "react";
import { DashboardSkeleton } from "@/components/feedback/loading-skeleton";
import { WorkspaceShell } from "@/components/layout/workspace-shell";
import { OrganizationProvider } from "@/features/organizations/hooks/use-organization-context";

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F5F8FC] p-6 sm:p-10">
          <div className="mx-auto max-w-6xl">
            <DashboardSkeleton />
          </div>
        </div>
      }
    >
      <OrganizationProvider>
        <WorkspaceShell>{children}</WorkspaceShell>
      </OrganizationProvider>
    </Suspense>
  );
}
