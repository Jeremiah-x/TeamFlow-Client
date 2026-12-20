"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Calendar,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { CardListSkeleton } from "@/components/feedback/loading-skeleton";
import { Avatar } from "@/components/ui/avatar";
import { PriorityBadge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { activityApi } from "@/features/activity/api/activity-api";
import { ActivityFeed } from "@/features/activity/components/activity-feed";
import { useOrganizationContext } from "@/features/organizations/hooks/use-organization-context";
import { projectsApi } from "@/features/projects/api/projects-api";
import { ProjectFormDialog } from "@/features/projects/components/project-form-dialog";
import { tasksApi } from "@/features/tasks/api/tasks-api";
import { TaskDetailPanel } from "@/features/tasks/components/task-detail-panel";
import { TaskFormDialog } from "@/features/tasks/components/task-form-dialog";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { queryKeys } from "@/lib/query/query-keys";
import {
  formatCompactDueDate,
  formatRelativeTime,
  isOverdue,
} from "@/lib/utils/format";
import type { TaskPriority, TaskResponseDTO, TaskStatus } from "@/types/api";

const ALL_VALUE = "__all__";

export default function ProjectDetailPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const { activeOrganizationId, activeOrganization, members, permissions } =
    useOrganizationContext();

  const urlTab = searchParams.get("tab") ?? "tasks";
  const urlStatus = (searchParams.get("status") ?? "") as TaskStatus | "";
  const urlPriority = (searchParams.get("priority") ?? "") as TaskPriority | "";
  const urlAssignee = searchParams.get("assignee_id") ?? "";
  const urlSearch = searchParams.get("search") ?? "";
  const urlOffset = Math.max(0, Number(searchParams.get("offset") ?? "0") || 0);
  const urlLimit = Math.min(
    100,
    Math.max(1, Number(searchParams.get("limit") ?? "20") || 20)
  );
  const drawerTaskId = searchParams.get("task");

  const [searchOverride, setSearchOverride] = React.useState<string | null>(null);
  const searchInput = searchOverride ?? urlSearch;
  const [editProjectOpen, setEditProjectOpen] = React.useState(false);
  const [deleteProjectOpen, setDeleteProjectOpen] = React.useState(false);
  const [createTaskOpen, setCreateTaskOpen] = React.useState(false);
  const [editingTask, setEditingTask] = React.useState<TaskResponseDTO | null>(
    null
  );
  const [deletingTask, setDeletingTask] =
    React.useState<TaskResponseDTO | null>(null);
  const [activityLimit, setActivityLimit] = React.useState(20);

  const updateQueryParams = React.useCallback(
    (updates: Record<string, string | null>, resetOffset = false) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (!value) {
          next.delete(key);
        } else {
          next.set(key, value);
        }
      }
      if (resetOffset) {
        next.delete("offset");
      }
      const qs = next.toString();
      router.replace(
        qs
          ? `/app/projects/${projectId}?${qs}`
          : `/app/projects/${projectId}`,
        { scroll: false }
      );
    },
    [projectId, router, searchParams]
  );

  // Debounce search query changes (~300ms) and reset pagination offset.
  React.useEffect(() => {
    if (searchInput === urlSearch) return;
    const handle = window.setTimeout(() => {
      updateQueryParams({ search: searchInput.trim() || null }, true);
    }, 300);
    return () => window.clearTimeout(handle);
  }, [searchInput, urlSearch, updateQueryParams]);

  const projectQuery = useQuery({
    queryKey: queryKeys.project(activeOrganizationId ?? "none", projectId),
    queryFn: ({ signal }) =>
      projectsApi.getById(activeOrganizationId!, projectId, signal),
    enabled: Boolean(activeOrganizationId && projectId),
  });

  const taskFilters = React.useMemo(
    () => ({
      status: urlStatus || undefined,
      priority: urlPriority || undefined,
      assignee_id: urlAssignee || undefined,
      search: urlSearch || undefined,
      limit: urlLimit,
      offset: urlOffset,
    }),
    [urlStatus, urlPriority, urlAssignee, urlSearch, urlLimit, urlOffset]
  );

  const tasksQuery = useQuery({
    queryKey: queryKeys.tasks(
      activeOrganizationId ?? "none",
      projectId,
      taskFilters
    ),
    queryFn: ({ signal }) =>
      tasksApi.list(activeOrganizationId!, projectId, taskFilters, signal),
    enabled: Boolean(activeOrganizationId && projectId),
  });

  const activityQuery = useQuery({
    queryKey: queryKeys.activities(activeOrganizationId ?? "none", {
      projectId,
      limit: activityLimit,
      offset: 0,
    }),
    queryFn: ({ signal }) =>
      activityApi.listProject(
        activeOrganizationId!,
        projectId,
        activityLimit,
        0,
        signal
      ),
    enabled: Boolean(activeOrganizationId && projectId),
  });

  const deleteProjectMutation = useMutation({
    mutationFn: () => projectsApi.remove(activeOrganizationId!, projectId),
    onSuccess: async () => {
      setDeleteProjectOpen(false);
      await queryClient.invalidateQueries({
        queryKey: queryKeys.projects(activeOrganizationId!),
      });
      await queryClient.invalidateQueries({
        queryKey: ["organization", activeOrganizationId!, "activities"],
      });
      toast.success("Project deleted.");
      router.replace("/app/projects");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to delete project."));
    },
  });

  const quickStatusMutation = useMutation({
    mutationFn: ({ taskId, status }: { taskId: string; status: TaskStatus }) =>
      tasksApi.updateStatus(activeOrganizationId!, projectId, taskId, status),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: [
          "organization",
          activeOrganizationId!,
          "projects",
          projectId,
          "tasks",
        ],
      });
      await queryClient.invalidateQueries({
        queryKey: ["organization", activeOrganizationId!, "activities"],
      });
      toast.success("Status updated.");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to update task status."));
    },
  });

  const deleteTaskMutation = useMutation({
    mutationFn: (taskId: string) =>
      tasksApi.remove(activeOrganizationId!, projectId, taskId),
    onSuccess: async () => {
      setDeletingTask(null);
      if (drawerTaskId === deletingTask?.id) {
        updateQueryParams({ task: null });
      }
      await queryClient.invalidateQueries({
        queryKey: [
          "organization",
          activeOrganizationId!,
          "projects",
          projectId,
          "tasks",
        ],
      });
      await queryClient.invalidateQueries({
        queryKey: ["organization", activeOrganizationId!, "activities"],
      });
      toast.success("Task deleted.");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to delete task."));
    },
  });

  if (projectQuery.isPending) {
    return <CardListSkeleton rows={4} />;
  }

  if (projectQuery.isError) {
    return (
      <ErrorState
        message={getErrorMessage(
          projectQuery.error,
          "Unable to load this project."
        )}
        status={
          isApiError(projectQuery.error) ? projectQuery.error.status : undefined
        }
        onRetry={() => void projectQuery.refetch()}
        action={
          <Link
            href="/app/projects"
            className="inline-flex h-8 items-center rounded-lg bg-[#0091FF] px-3 text-xs font-medium text-white"
          >
            Back to projects
          </Link>
        }
      />
    );
  }

  const project = projectQuery.data;
  const tasks = tasksQuery.data?.data ?? [];
  const pagination = tasksQuery.data?.pagination ?? {
    limit: urlLimit,
    offset: urlOffset,
    total: 0,
  };
  const hasFilters = Boolean(
    urlStatus || urlPriority || urlAssignee || urlSearch
  );
  const memberById = new Map(members.map((m) => [m.user_id, m]));

  return (
    <div className="space-y-6">
      {/* Breadcrumb & header */}
      <div className="space-y-3">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs text-[#718096]"
        >
          <Link href="/app" className="hover:text-[#113264]">
            {activeOrganization?.name ?? "Workspace"}
          </Link>
          <span>/</span>
          <Link href="/app/projects" className="hover:text-[#113264]">
            Projects
          </Link>
          <span>/</span>
          <span className="font-medium text-[#113264]">{project.name}</span>
        </nav>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight text-[#113264]">
              {project.name}
            </h1>
            <p className="mt-1 text-sm text-[#718096]">
              {project.description || "No project description provided."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {permissions.canUpdateProject && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setEditProjectOpen(true)}
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit project
              </Button>
            )}
            {permissions.canDeleteProject && (
              <Button
                variant="danger"
                size="sm"
                onClick={() => setDeleteProjectOpen(true)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </Button>
            )}
            {permissions.canCreateTask && (
              <Button
                size="sm"
                onClick={() => {
                  setEditingTask(null);
                  setCreateTaskOpen(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                New task
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Workspace Tabs */}
      <Tabs
        value={urlTab}
        onValueChange={(nextTab) => updateQueryParams({ tab: nextTab })}
      >
        <TabsList>
          <TabsTrigger value="tasks">Tasks</TabsTrigger>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>

        <TabsContent value="tasks" className="space-y-4">
          {/* Filters bar */}
          <Card>
            <CardContent className="pt-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
                <div className="relative lg:col-span-4">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#718096]" />
                  <Input
                    value={searchInput}
                    onChange={(e) => setSearchOverride(e.target.value)}
                    placeholder="Search tasks by title..."
                    aria-label="Search tasks by title"
                    className="pl-9"
                  />
                </div>

                <div className="lg:col-span-3">
                  <Select
                    value={urlStatus || ALL_VALUE}
                    onValueChange={(v) =>
                      updateQueryParams(
                        { status: v === ALL_VALUE ? null : v },
                        true
                      )
                    }
                  >
                    <SelectTrigger aria-label="Filter by status">
                      <SelectValue placeholder="All statuses" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ALL_VALUE}>All statuses</SelectItem>
                      <SelectItem value="todo">Todo</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="in_review">In Review</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="lg:col-span-2">
                  <Select
                    value={urlPriority || ALL_VALUE}
                    onValueChange={(v) =>
                      updateQueryParams(
                        { priority: v === ALL_VALUE ? null : v },
                        true
                      )
                    }
                  >
                    <SelectTrigger aria-label="Filter by priority">
                      <SelectValue placeholder="All priorities" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ALL_VALUE}>All priorities</SelectItem>
                      <SelectItem value="urgent">Urgent</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="low">Low</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="lg:col-span-3 flex items-center gap-2">
                  <div className="flex-1">
                    <Select
                      value={urlAssignee || ALL_VALUE}
                      onValueChange={(v) =>
                        updateQueryParams(
                          { assignee_id: v === ALL_VALUE ? null : v },
                          true
                        )
                      }
                    >
                      <SelectTrigger aria-label="Filter by assignee">
                        <SelectValue placeholder="All assignees" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={ALL_VALUE}>All assignees</SelectItem>
                        {members.map((m) => (
                          <SelectItem key={m.user_id} value={m.user_id}>
                            {m.full_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  {hasFilters && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSearchOverride(null);
                        updateQueryParams(
                          {
                            status: null,
                            priority: null,
                            assignee_id: null,
                            search: null,
                          },
                          true
                        );
                      }}
                    >
                      Reset
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Task list */}
          {tasksQuery.isPending ? (
            <CardListSkeleton rows={5} />
          ) : tasksQuery.isError ? (
            <ErrorState
              message={getErrorMessage(tasksQuery.error)}
              status={
                isApiError(tasksQuery.error)
                  ? tasksQuery.error.status
                  : undefined
              }
              onRetry={() => void tasksQuery.refetch()}
            />
          ) : tasks.length === 0 ? (
            <EmptyState
              icon={CheckSquare}
              title={hasFilters ? "No tasks match filters" : "No tasks yet"}
              description={
                hasFilters
                  ? "Try adjusting or clearing your filters to see tasks in this project."
                  : "Create the first task in this project to begin tracking work."
              }
              action={
                !hasFilters && permissions.canCreateTask ? (
                  <Button
                    onClick={() => {
                      setEditingTask(null);
                      setCreateTaskOpen(true);
                    }}
                  >
                    <Plus className="h-4 w-4" />
                    Create task
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <Card>
              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E4EAF2] text-[11px] font-semibold uppercase tracking-wider text-[#718096]">
                      <th className="py-3 pl-5 pr-4">Task</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3">Priority</th>
                      <th className="py-3 px-3">Assignee</th>
                      <th className="py-3 px-3">Due date</th>
                      <th className="py-3 px-3">Updated</th>
                      <th className="py-3 pl-3 pr-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4EAF2]">
                    {tasks.map((task) => {
                      const assignee = task.assignee_id
                        ? memberById.get(task.assignee_id)
                        : undefined;
                      const overdue = isOverdue(task.due_date, task.status);

                      return (
                        <tr
                          key={task.id}
                          className="hover:bg-[#F5F8FC]/80 transition-colors"
                        >
                          <td className="py-3.5 pl-5 pr-4 max-w-xs">
                            <button
                              type="button"
                              onClick={() =>
                                updateQueryParams({ task: task.id })
                              }
                              className="text-left text-sm font-medium text-[#113264] hover:text-[#0091FF] cursor-pointer line-clamp-1"
                            >
                              {task.title}
                            </button>
                          </td>

                          <td className="py-3.5 px-3">
                            {permissions.canUpdateTask ? (
                              <div className="w-34">
                                <Select
                                  value={task.status}
                                  onValueChange={(v) =>
                                    quickStatusMutation.mutate({
                                      taskId: task.id,
                                      status: v as TaskStatus,
                                    })
                                  }
                                >
                                  <SelectTrigger
                                    aria-label={`Status for ${task.title}`}
                                    className="h-8 text-xs"
                                  >
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="todo">Todo</SelectItem>
                                    <SelectItem value="in_progress">
                                      In Progress
                                    </SelectItem>
                                    <SelectItem value="in_review">
                                      In Review
                                    </SelectItem>
                                    <SelectItem value="completed">
                                      Completed
                                    </SelectItem>
                                    <SelectItem value="cancelled">
                                      Cancelled
                                    </SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                            ) : (
                              <StatusBadge status={task.status} />
                            )}
                          </td>

                          <td className="py-3.5 px-3">
                            <PriorityBadge priority={task.priority} />
                          </td>

                          <td className="py-3.5 px-3">
                            {assignee ? (
                              <div className="flex items-center gap-2">
                                <Avatar name={assignee.full_name} size="xs" />
                                <span className="truncate max-w-[120px] text-xs text-[#20334D]">
                                  {assignee.full_name}
                                </span>
                              </div>
                            ) : (
                              <span className="text-xs text-[#718096]">
                                Unassigned
                              </span>
                            )}
                          </td>

                          <td className="py-3.5 px-3 text-xs">
                            <span
                              className={`inline-flex items-center gap-1 ${
                                overdue
                                  ? "font-semibold text-[#D9485F]"
                                  : "text-[#718096]"
                              }`}
                            >
                              <Calendar className="h-3.5 w-3.5" aria-hidden />
                              <span>{formatCompactDueDate(task.due_date)}</span>
                            </span>
                          </td>

                          <td className="py-3.5 px-3 text-xs text-[#718096] whitespace-nowrap">
                            {formatRelativeTime(task.updated_at)}
                          </td>

                          <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() =>
                                  updateQueryParams({ task: task.id })
                                }
                              >
                                Open
                              </Button>
                              {permissions.canUpdateTask && (
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  aria-label={`Edit ${task.title}`}
                                  onClick={() => {
                                    setEditingTask(task);
                                    setCreateTaskOpen(true);
                                  }}
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </Button>
                              )}
                              {permissions.canDeleteTask && (
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  aria-label={`Delete ${task.title}`}
                                  onClick={() => setDeletingTask(task)}
                                  className="text-[#D9485F] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile compact cards */}
              <div className="divide-y divide-[#E4EAF2] md:hidden">
                {tasks.map((task) => {
                  const assignee = task.assignee_id
                    ? memberById.get(task.assignee_id)
                    : undefined;
                  return (
                    <div key={task.id} className="p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/app/projects/${projectId}/tasks/${task.id}`}
                          className="text-sm font-semibold text-[#113264] hover:text-[#0091FF]"
                        >
                          {task.title}
                        </Link>
                        <StatusBadge status={task.status} />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#718096]">
                        <div className="flex items-center gap-2">
                          <PriorityBadge priority={task.priority} />
                          <span>{formatCompactDueDate(task.due_date)}</span>
                        </div>
                        <span>{assignee ? assignee.full_name : "Unassigned"}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination */}
              <div className="flex flex-col gap-2 border-t border-[#E4EAF2] px-5 py-3.5 text-xs text-[#718096] sm:flex-row sm:items-center sm:justify-between">
                <span>
                  Showing {pagination.offset + 1}–
                  {Math.min(
                    pagination.offset + tasks.length,
                    pagination.total
                  )}{" "}
                  of {pagination.total} tasks
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={pagination.offset <= 0}
                    onClick={() =>
                      updateQueryParams({
                        offset: String(
                          Math.max(0, pagination.offset - pagination.limit)
                        ),
                      })
                    }
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Previous
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={
                      pagination.offset + tasks.length >= pagination.total
                    }
                    onClick={() =>
                      updateQueryParams({
                        offset: String(pagination.offset + pagination.limit),
                      })
                    }
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="overview" className="space-y-5">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle>Project summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <p className="leading-relaxed text-[#20334D]">
                  {project.description || "No description has been added yet."}
                </p>
                <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E4EAF2] bg-[#F5F8FC] p-3.5 text-xs">
                  <div>
                    <p className="text-[#718096]">Created</p>
                    <p className="mt-1 font-medium text-[#113264]">
                      {formatRelativeTime(project.created_at)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#718096]">Total tasks</p>
                    <p className="mt-1 font-medium text-[#113264]">
                      {tasksQuery.isSuccess ? pagination.total : "—"}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle>Recent project activity</CardTitle>
              </CardHeader>
              <CardContent>
                <ActivityFeed
                  items={(activityQuery.data?.data ?? []).slice(0, 6)}
                  total={(activityQuery.data?.data ?? []).slice(0, 6).length}
                  isLoading={activityQuery.isPending}
                  error={activityQuery.error}
                  onRetry={() => void activityQuery.refetch()}
                  compact
                />
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="activity">
          <Card>
            <CardHeader>
              <CardTitle>Project &amp; task activity</CardTitle>
            </CardHeader>
            <CardContent>
              <ActivityFeed
                items={activityQuery.data?.data ?? []}
                total={activityQuery.data?.pagination.total ?? 0}
                isLoading={activityQuery.isPending}
                isFetchingMore={activityQuery.isFetching}
                error={activityQuery.error}
                onRetry={() => void activityQuery.refetch()}
                onLoadMore={() =>
                  setActivityLimit((prev) => Math.min(prev + 20, 100))
                }
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Right-side task detail drawer */}
      {drawerTaskId && activeOrganizationId && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Task details"
        >
          <div
            className="fixed inset-0 bg-[#113264]/30 backdrop-blur-[1px]"
            onClick={() => updateQueryParams({ task: null })}
            aria-hidden
          />
          <div className="relative z-10 h-full w-full max-w-xl overflow-y-auto border-l border-[#E4EAF2] bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#E4EAF2] pb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#718096]">
                Task Detail
              </span>
              <button
                type="button"
                aria-label="Close task detail drawer"
                onClick={() => updateQueryParams({ task: null })}
                className="rounded-lg p-1.5 text-[#718096] hover:bg-[#F5F8FC] hover:text-[#113264] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <TaskDetailPanel
              organizationId={activeOrganizationId}
              projectId={projectId}
              projectName={project.name}
              taskId={drawerTaskId}
              showFullPageLink
              onDeleted={() => updateQueryParams({ task: null })}
            />
          </div>
        </div>
      )}

      {activeOrganizationId && (
        <>
          <ProjectFormDialog
            open={editProjectOpen}
            onOpenChange={setEditProjectOpen}
            organizationId={activeOrganizationId}
            project={project}
          />
          <TaskFormDialog
            open={createTaskOpen}
            onOpenChange={setCreateTaskOpen}
            organizationId={activeOrganizationId}
            projectId={projectId}
            task={editingTask}
          />
        </>
      )}

      <ConfirmDialog
        open={deleteProjectOpen}
        onOpenChange={setDeleteProjectOpen}
        title="Delete project"
        description={`Delete "${project.name}"? Deleting a project permanently deletes all tasks and comments inside it.`}
        confirmLabel="Delete project"
        loading={deleteProjectMutation.isPending}
        onConfirm={() => deleteProjectMutation.mutate()}
      />

      <ConfirmDialog
        open={Boolean(deletingTask)}
        onOpenChange={(open) => {
          if (!open) setDeletingTask(null);
        }}
        title="Delete task"
        description={`Delete "${deletingTask?.title ?? "this task"}"? This will also remove all comments on this task.`}
        confirmLabel="Delete task"
        loading={deleteTaskMutation.isPending}
        onConfirm={() => {
          if (deletingTask) {
            deleteTaskMutation.mutate(deletingTask.id);
          }
        }}
      />
    </div>
  );
}
