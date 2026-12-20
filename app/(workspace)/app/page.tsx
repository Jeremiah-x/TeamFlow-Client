"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Folder, Plus } from "lucide-react";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { CardListSkeleton } from "@/components/feedback/loading-skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { activityApi } from "@/features/activity/api/activity-api";
import { ActivityFeed } from "@/features/activity/components/activity-feed";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { getDashboardRepository } from "@/features/dashboard/api/dashboard-repository";
import { DashboardMetricsRow } from "@/features/dashboard/components/dashboard-metrics-row";
import { DashboardMyTasksCard } from "@/features/dashboard/components/dashboard-my-tasks-card";
import { ProjectOverviewChart } from "@/features/dashboard/components/project-overview-chart";
import { useOrganizationContext } from "@/features/organizations/hooks/use-organization-context";
import { projectsApi } from "@/features/projects/api/projects-api";
import { ProjectFormDialog } from "@/features/projects/components/project-form-dialog";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { queryKeys } from "@/lib/query/query-keys";
import { formatRelativeTime } from "@/lib/utils/format";

export default function DashboardPage() {
  const { user } = useAuth();
  const { activeOrganizationId, activeOrganization, permissions } =
    useOrganizationContext();
  const [createProjectOpen, setCreateProjectOpen] = React.useState(false);

  const firstName = user?.full_name?.trim().split(/\s+/)[0] || "there";

  const dashboardRepo = getDashboardRepository();
  const demoQuery = useQuery({
    queryKey: queryKeys.dashboard(activeOrganizationId ?? "none", "demo"),
    queryFn: () => dashboardRepo.getAggregates(activeOrganizationId!),
    enabled: Boolean(activeOrganizationId),
  });

  const projectsQuery = useQuery({
    queryKey: queryKeys.projects(activeOrganizationId ?? "none"),
    queryFn: ({ signal }) => projectsApi.list(activeOrganizationId!, signal),
    enabled: Boolean(activeOrganizationId),
  });

  const activityQuery = useQuery({
    queryKey: queryKeys.activities(activeOrganizationId ?? "none", {
      limit: 5,
      offset: 0,
    }),
    queryFn: ({ signal }) =>
      activityApi.listOrganization(
        activeOrganizationId!,
        { limit: 5, offset: 0 },
        signal
      ),
    enabled: Boolean(activeOrganizationId),
  });

  const liveProjects = projectsQuery.data ?? [];
  const demoSnapshot = demoQuery.data;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#113264]">
            Welcome back, {firstName}!
          </h1>
          <p className="mt-1 text-sm text-[#718096]">
            Here&apos;s what&apos;s happening in{" "}
            <span className="font-medium text-[#20334D]">
              {activeOrganization?.name ?? "your workspace"}
            </span>{" "}
            today.
          </p>
        </div>

        {permissions.canCreateProject && (
          <Button onClick={() => setCreateProjectOpen(true)}>
            <Plus className="h-4 w-4" />
            New Project
          </Button>
        )}
      </div>

      {/* Isolated Demo Metric Cards */}
      {demoSnapshot ? (
        <DashboardMetricsRow metrics={demoSnapshot.metrics} />
      ) : (
        <Card>
          <CardContent className="py-6 text-xs text-[#718096]">
            Live organization-wide dashboard aggregation is not yet exposed by
            the Go API. Enable <code>NEXT_PUBLIC_DEMO_MODE=true</code> to
            preview illustrative metric cards.
          </CardContent>
        </Card>
      )}

      {/* Middle row: Chart (Demo) & My Tasks (Demo) */}
      {demoSnapshot && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="xl:col-span-6">
            <ProjectOverviewChart data={demoSnapshot.overviewSeries} />
          </div>
          <div className="xl:col-span-6">
            <DashboardMyTasksCard tasks={demoSnapshot.myTasks} />
          </div>
        </div>
      )}

      {/* Bottom row: Live Projects & Live Recent Activity */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <Card className="xl:col-span-6">
          <CardHeader className="items-center">
            <div className="flex items-center gap-2">
              <CardTitle>Your Projects</CardTitle>
              <Badge tone="success">Live</Badge>
            </div>
            <Link
              href="/app/projects"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0091FF] hover:underline"
            >
              <span>View all</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent>
            {projectsQuery.isPending ? (
              <CardListSkeleton rows={3} />
            ) : projectsQuery.isError ? (
              <ErrorState
                message={getErrorMessage(projectsQuery.error)}
                status={
                  isApiError(projectsQuery.error)
                    ? projectsQuery.error.status
                    : undefined
                }
                onRetry={() => void projectsQuery.refetch()}
              />
            ) : liveProjects.length === 0 ? (
              <EmptyState
                icon={Folder}
                title="No projects yet"
                description="Create your first project to start organizing tasks."
                action={
                  permissions.canCreateProject ? (
                    <Button
                      size="sm"
                      onClick={() => setCreateProjectOpen(true)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      New Project
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <div className="divide-y divide-[#E4EAF2]">
                {liveProjects.slice(0, 5).map((project) => (
                  <Link
                    key={project.id}
                    href={`/app/projects/${project.id}`}
                    className="flex items-center justify-between gap-3 py-3 group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EAF5FF] text-[#0091FF]">
                        <Folder className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#113264] group-hover:text-[#0091FF]">
                          {project.name}
                        </p>
                        <p className="truncate text-xs text-[#718096]">
                          {project.description || "No description"}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs text-[#718096] shrink-0">
                      {formatRelativeTime(project.updated_at)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="xl:col-span-6">
          <CardHeader className="items-center">
            <div className="flex items-center gap-2">
              <CardTitle>Recent Activity</CardTitle>
              <Badge tone="success">Live</Badge>
            </div>
            <Link
              href="/app/activity"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0091FF] hover:underline"
            >
              <span>View all</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent>
            <ActivityFeed
              items={activityQuery.data?.data ?? []}
              total={(activityQuery.data?.data ?? []).length}
              isLoading={activityQuery.isPending}
              error={activityQuery.error}
              onRetry={() => void activityQuery.refetch()}
              compact
              emptyTitle="No workspace activity yet"
              emptyDescription="Create a project or task to start seeing real-time organization history."
            />
          </CardContent>
        </Card>
      </div>

      {activeOrganizationId && (
        <ProjectFormDialog
          open={createProjectOpen}
          onOpenChange={setCreateProjectOpen}
          organizationId={activeOrganizationId}
        />
      )}
    </div>
  );
}
