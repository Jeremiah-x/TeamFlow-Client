"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Calendar, CheckSquare, Folder, Info } from "lucide-react";
import { DemoDataBadge } from "@/components/feedback/demo-data-badge";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { CardListSkeleton } from "@/components/feedback/loading-skeleton";
import { Avatar } from "@/components/ui/avatar";
import { PriorityBadge, StatusBadge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { DASHBOARD_DEMO_SNAPSHOT } from "@/features/dashboard/mocks/dashboard-fixtures";
import { useOrganizationContext } from "@/features/organizations/hooks/use-organization-context";
import { projectsApi } from "@/features/projects/api/projects-api";
import { tasksApi } from "@/features/tasks/api/tasks-api";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { queryKeys } from "@/lib/query/query-keys";
import { formatCompactDueDate, isOverdue } from "@/lib/utils/format";

const DEMO_SCOPE = "__demo_all__";

type TaskViewFilter = "all" | "assigned_to_me" | "overdue" | "due_soon" | "completed";

export default function MyTasksCenterPage() {
  const { user } = useAuth();
  const { activeOrganizationId, activeOrganization, members } =
    useOrganizationContext();

  const [selectedScope, setSelectedScope] = React.useState<string>(DEMO_SCOPE);
  const [viewFilter, setViewFilter] = React.useState<TaskViewFilter>("all");
  const [renderNowMs] = React.useState(() => Date.now());

  const projectsQuery = useQuery({
    queryKey: queryKeys.projects(activeOrganizationId ?? "none"),
    queryFn: ({ signal }) => projectsApi.list(activeOrganizationId!, signal),
    enabled: Boolean(activeOrganizationId),
  });

  const isDemoScope = selectedScope === DEMO_SCOPE;
  const selectedProject = (projectsQuery.data ?? []).find(
    (p) => p.id === selectedScope
  );

  const liveProjectTasksQuery = useQuery({
    queryKey: queryKeys.tasks(
      activeOrganizationId ?? "none",
      isDemoScope ? "none" : selectedScope,
      {
        limit: 50,
        offset: 0,
        assignee_id:
          viewFilter === "assigned_to_me" ? user?.user_id : undefined,
        status: viewFilter === "completed" ? "completed" : undefined,
      }
    ),
    queryFn: ({ signal }) =>
      tasksApi.list(
        activeOrganizationId!,
        selectedScope,
        {
          limit: 50,
          offset: 0,
          assignee_id:
            viewFilter === "assigned_to_me" ? user?.user_id : undefined,
          status: viewFilter === "completed" ? "completed" : undefined,
        },
        signal
      ),
    enabled: Boolean(activeOrganizationId && !isDemoScope),
  });

  const memberById = new Map(members.map((m) => [m.user_id, m]));

  const filteredDemoTasks = React.useMemo(() => {
    const items = DASHBOARD_DEMO_SNAPSHOT.myTasks;
    switch (viewFilter) {
      case "assigned_to_me":
        return items.filter((t) => t.assignedToMe);
      case "overdue":
        return items.filter((t) => t.overdue);
      case "due_soon":
        return items.filter((t) => t.dueSoon);
      case "completed":
        return items.filter((t) => t.status === "completed");
      default:
        return items;
    }
  }, [viewFilter]);

  const filteredLiveTasks = React.useMemo(() => {
    const items = liveProjectTasksQuery.data?.data ?? [];
    if (viewFilter === "overdue") {
      return items.filter((t) => isOverdue(t.due_date, t.status));
    }
    if (viewFilter === "due_soon") {
      const threeDays = 1000 * 60 * 60 * 24 * 3;
      return items.filter((t) => {
        if (!t.due_date || t.status === "completed" || t.status === "cancelled") {
          return false;
        }
        const due = new Date(t.due_date).getTime();
        return due >= renderNowMs && due <= renderNowMs + threeDays;
      });
    }
    return items;
  }, [liveProjectTasksQuery.data, viewFilter, renderNowMs]);

  const viewTabs: { key: TaskViewFilter; label: string }[] = [
    { key: "all", label: "All tasks" },
    { key: "assigned_to_me", label: "Assigned to me" },
    { key: "overdue", label: "Overdue" },
    { key: "due_soon", label: "Due soon" },
    { key: "completed", label: "Completed" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-[#113264]">
              Tasks Center
            </h1>
            {isDemoScope && <DemoDataBadge />}
          </div>
          <p className="mt-1 text-sm text-[#718096]">
            Review tasks across {activeOrganization?.name}. Select a specific
            project to inspect live API tasks.
          </p>
        </div>

        <div className="w-full sm:w-64">
          <Select value={selectedScope} onValueChange={setSelectedScope}>
            <SelectTrigger aria-label="Select task scope">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={DEMO_SCOPE}>
                All projects (Demo preview)
              </SelectItem>
              {(projectsQuery.data ?? []).map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name} (Live)
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {isDemoScope && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#CBE5FF] bg-[#EAF5FF] px-4 py-3 text-xs text-[#113264]">
          <Info className="h-4 w-4 shrink-0 text-[#0091FF] mt-0.5" />
          <span>
            Cross-project task aggregation is not yet exposed as a single
            organization-wide API endpoint. Showing isolated{" "}
            <strong>Demo data</strong> below; pick any project in the selector
            above to query real tasks directly.
          </span>
        </div>
      )}

      <Card>
        <CardHeader className="flex-col sm:flex-row sm:items-center pb-0">
          <CardTitle className="pb-3">
            {isDemoScope
              ? "Illustrative cross-project tasks"
              : `Live tasks in ${selectedProject?.name ?? "project"}`}
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="flex items-center gap-4 border-b border-[#E4EAF2] overflow-x-auto">
            {viewTabs.map((tab) => {
              const active = viewFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setViewFilter(tab.key)}
                  className={`whitespace-nowrap border-b-2 pb-2.5 pt-1 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? "border-[#0091FF] text-[#113264]"
                      : "border-transparent text-[#718096] hover:text-[#113264]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {isDemoScope ? (
            filteredDemoTasks.length === 0 ? (
              <EmptyState
                icon={CheckSquare}
                title="No demo tasks in this view"
                description="Switch tabs above or select a live project from the dropdown."
              />
            ) : (
              <div className="divide-y divide-[#E4EAF2]">
                {filteredDemoTasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#113264]">
                        {task.title}
                      </p>
                      <p className="text-xs text-[#718096]">
                        {task.projectName} · Demo fixture (read-only)
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <StatusBadge status={task.status} />
                      <PriorityBadge priority={task.priority} />
                      <span className="inline-flex items-center gap-1 text-xs text-[#718096]">
                        <Calendar className="h-3.5 w-3.5" />
                        {task.dueLabel}
                      </span>
                      <Avatar name={task.assigneeName} size="xs" />
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : liveProjectTasksQuery.isPending ? (
            <CardListSkeleton rows={4} />
          ) : liveProjectTasksQuery.isError ? (
            <ErrorState
              message={getErrorMessage(liveProjectTasksQuery.error)}
              status={
                isApiError(liveProjectTasksQuery.error)
                  ? liveProjectTasksQuery.error.status
                  : undefined
              }
              onRetry={() => void liveProjectTasksQuery.refetch()}
            />
          ) : filteredLiveTasks.length === 0 ? (
            <EmptyState
              icon={Folder}
              title="No tasks found in this view"
              description="Open the project workspace to create or update tasks."
              action={
                <Link
                  href={`/app/projects/${selectedScope}`}
                  className="inline-flex h-8 items-center rounded-lg bg-[#0091FF] px-3 text-xs font-medium text-white hover:bg-[#007EE0]"
                >
                  Open project workspace
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-[#E4EAF2]">
              {filteredLiveTasks.map((task) => {
                const assignee = task.assignee_id
                  ? memberById.get(task.assignee_id)
                  : undefined;
                return (
                  <div
                    key={task.id}
                    className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/app/projects/${task.project_id}/tasks/${task.id}`}
                        className="text-sm font-medium text-[#113264] hover:text-[#0091FF]"
                      >
                        {task.title}
                      </Link>
                      <p className="text-xs text-[#718096]">
                        {selectedProject?.name}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <StatusBadge status={task.status} />
                      <PriorityBadge priority={task.priority} />
                      <span className="inline-flex items-center gap-1 text-xs text-[#718096]">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatCompactDueDate(task.due_date)}
                      </span>
                      {assignee ? (
                        <Avatar name={assignee.full_name} size="xs" />
                      ) : (
                        <span className="text-xs text-[#718096]">
                          Unassigned
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
