"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Calendar,
  ExternalLink,
  Folder,
  Pencil,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { ErrorState } from "@/components/feedback/error-state";
import { CardListSkeleton } from "@/components/feedback/loading-skeleton";
import { PriorityBadge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { TaskCommentsPanel } from "@/features/comments/components/task-comments-panel";
import { useOrganizationContext } from "@/features/organizations/hooks/use-organization-context";
import { tasksApi } from "@/features/tasks/api/tasks-api";
import { TaskFormDialog } from "@/features/tasks/components/task-form-dialog";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { queryKeys } from "@/lib/query/query-keys";
import {
  formatRelativeTime,
  formatShortDate,
  isOverdue,
} from "@/lib/utils/format";
import type { TaskPriority, TaskStatus } from "@/types/api";

interface TaskDetailPanelProps {
  organizationId: string;
  projectId: string;
  projectName?: string;
  taskId: string;
  showFullPageLink?: boolean;
  onDeleted?: () => void;
}

const UNASSIGNED_VALUE = "__unassigned__";

export function TaskDetailPanel({
  organizationId,
  projectId,
  projectName,
  taskId,
  showFullPageLink = false,
  onDeleted,
}: TaskDetailPanelProps) {
  const queryClient = useQueryClient();
  const { members, permissions } = useOrganizationContext();

  const [editOpen, setEditOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [activityLimit, setActivityLimit] = React.useState(20);

  const taskQuery = useQuery({
    queryKey: queryKeys.task(organizationId, projectId, taskId),
    queryFn: ({ signal }) =>
      tasksApi.getById(organizationId, projectId, taskId, signal),
  });

  const activityQuery = useQuery({
    queryKey: queryKeys.activities(organizationId, {
      projectId,
      taskId,
      limit: activityLimit,
      offset: 0,
    }),
    queryFn: ({ signal }) =>
      activityApi.listTask(
        organizationId,
        projectId,
        taskId,
        activityLimit,
        0,
        signal
      ),
  });

  const invalidateTask = async () => {
    await queryClient.invalidateQueries({
      queryKey: queryKeys.task(organizationId, projectId, taskId),
    });
    await queryClient.invalidateQueries({
      queryKey: ["organization", organizationId, "projects", projectId, "tasks"],
    });
    await queryClient.invalidateQueries({
      queryKey: ["organization", organizationId, "activities"],
    });
  };

  const statusMutation = useMutation({
    mutationFn: (status: TaskStatus) =>
      tasksApi.updateStatus(organizationId, projectId, taskId, status),
    onSuccess: async () => {
      await invalidateTask();
      toast.success("Task status updated.");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to update status."));
    },
  });

  const priorityMutation = useMutation({
    mutationFn: (priority: TaskPriority) =>
      tasksApi.updatePriority(organizationId, projectId, taskId, priority),
    onSuccess: async () => {
      await invalidateTask();
      toast.success("Task priority updated.");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to update priority."));
    },
  });

  const assigneeMutation = useMutation({
    mutationFn: (assigneeId: string | null) =>
      tasksApi.updateAssignee(organizationId, projectId, taskId, assigneeId),
    onSuccess: async () => {
      await invalidateTask();
      toast.success("Task assignee updated.");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to update assignee."));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => tasksApi.remove(organizationId, projectId, taskId),
    onSuccess: async () => {
      setDeleteOpen(false);
      await queryClient.invalidateQueries({
        queryKey: ["organization", organizationId, "projects", projectId, "tasks"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["organization", organizationId, "activities"],
      });
      toast.success("Task deleted.");
      onDeleted?.();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to delete task."));
    },
  });

  if (taskQuery.isPending) {
    return <CardListSkeleton rows={3} />;
  }

  if (taskQuery.isError) {
    return (
      <ErrorState
        message={getErrorMessage(taskQuery.error, "Unable to load task details.")}
        status={isApiError(taskQuery.error) ? taskQuery.error.status : undefined}
        onRetry={() => void taskQuery.refetch()}
      />
    );
  }

  const task = taskQuery.data;
  const assignee = members.find((m) => m.user_id === task.assignee_id);
  const overdue = isOverdue(task.due_date, task.status);

  return (
    <div className="space-y-6">
      {/* Header & actions */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href={`/app/projects/${projectId}`}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#EAF5FF] px-2.5 py-1 text-xs font-medium text-[#0070CC] hover:bg-[#D8EDFF]"
          >
            <Folder className="h-3.5 w-3.5" />
            <span>{projectName ?? "Project"}</span>
          </Link>

          <div className="flex items-center gap-1.5">
            {showFullPageLink && (
              <Link
                href={`/app/projects/${projectId}/tasks/${task.id}`}
                aria-label="Open full task page"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E4EAF2] bg-white px-2.5 text-xs font-medium text-[#20334D] hover:bg-[#F5F8FC]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Full view</span>
              </Link>
            )}
            {permissions.canUpdateTask && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setEditOpen(true)}
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </Button>
            )}
            {permissions.canDeleteTask && (
              <Button
                size="sm"
                variant="danger"
                onClick={() => setDeleteOpen(true)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </Button>
            )}
          </div>
        </div>

        <h2 className="text-xl font-semibold text-[#113264] leading-snug">
          {task.title}
        </h2>

        <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#20334D]">
          {task.description || (
            <span className="text-[#718096]">No description provided.</span>
          )}
        </p>
      </div>

      {/* Metadata grid */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E4EAF2] bg-[#F5F8FC]/70 p-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#718096]">
            Status
          </p>
          {permissions.canUpdateTask ? (
            <Select
              value={task.status}
              onValueChange={(v) => statusMutation.mutate(v as TaskStatus)}
              disabled={statusMutation.isPending}
            >
              <SelectTrigger aria-label="Task status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todo">Todo</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="in_review">In Review</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          ) : (
            <StatusBadge status={task.status} />
          )}
        </div>

        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#718096]">
            Priority
          </p>
          {permissions.canUpdateTask ? (
            <Select
              value={task.priority}
              onValueChange={(v) => priorityMutation.mutate(v as TaskPriority)}
              disabled={priorityMutation.isPending}
            >
              <SelectTrigger aria-label="Task priority">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="urgent">Urgent</SelectItem>
              </SelectContent>
            </Select>
          ) : (
            <PriorityBadge priority={task.priority} />
          )}
        </div>

        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#718096]">
            Assignee
          </p>
          {permissions.canUpdateTask ? (
            <Select
              value={task.assignee_id ?? UNASSIGNED_VALUE}
              onValueChange={(v) =>
                assigneeMutation.mutate(v === UNASSIGNED_VALUE ? null : v)
              }
              disabled={assigneeMutation.isPending}
            >
              <SelectTrigger aria-label="Task assignee">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={UNASSIGNED_VALUE}>Unassigned</SelectItem>
                {members.map((m) => (
                  <SelectItem key={m.user_id} value={m.user_id}>
                    {m.full_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <p className="text-sm font-medium text-[#113264]">
              {assignee ? assignee.full_name : "Unassigned"}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#718096]">
            Due date
          </p>
          <p
            className={`inline-flex items-center gap-1.5 text-sm font-medium ${
              overdue ? "text-[#D9485F]" : "text-[#113264]"
            }`}
          >
            <Calendar className="h-4 w-4 text-[#718096]" aria-hidden />
            <span>
              {formatShortDate(task.due_date)}
              {overdue ? " (Overdue)" : ""}
            </span>
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#718096]">
        <span>Created {formatRelativeTime(task.created_at)}</span>
        <span>Updated {formatRelativeTime(task.updated_at)}</span>
      </div>

      {/* Comments & Activity Tabs */}
      <Tabs defaultValue="comments">
        <TabsList>
          <TabsTrigger value="comments">Comments</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>

        <TabsContent value="comments">
          <TaskCommentsPanel
            organizationId={organizationId}
            projectId={projectId}
            taskId={task.id}
          />
        </TabsContent>

        <TabsContent value="activity">
          <ActivityFeed
            items={activityQuery.data?.data ?? []}
            total={activityQuery.data?.pagination.total ?? 0}
            isLoading={activityQuery.isPending}
            isFetchingMore={activityQuery.isFetching}
            error={activityQuery.error}
            onRetry={() => void activityQuery.refetch()}
            onLoadMore={() => setActivityLimit((prev) => Math.min(prev + 20, 100))}
            compact
            emptyTitle="No task activity yet"
            emptyDescription="Status changes, assignments, updates, and comments on this task appear here."
          />
        </TabsContent>
      </Tabs>

      <TaskFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        organizationId={organizationId}
        projectId={projectId}
        task={task}
      />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete task"
        description={`Delete "${task.title}"? This will also permanently delete its comments.`}
        confirmLabel="Delete task"
        loading={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate()}
      />
    </div>
  );
}
