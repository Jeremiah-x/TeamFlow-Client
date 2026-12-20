"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input, Label, Textarea } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useOrganizationContext } from "@/features/organizations/hooks/use-organization-context";
import {
  buildTaskUpdatePayload,
  tasksApi,
} from "@/features/tasks/api/tasks-api";
import {
  taskFormSchema,
  type TaskFormValues,
} from "@/features/tasks/schemas/task-schemas";
import { getErrorMessage } from "@/lib/api/errors";
import { queryKeys } from "@/lib/query/query-keys";
import type { TaskPriority, TaskResponseDTO, TaskStatus } from "@/types/api";

interface TaskFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organizationId: string;
  projectId: string;
  task?: TaskResponseDTO | null;
  onSaved?: (task: TaskResponseDTO) => void;
}

const UNASSIGNED_VALUE = "__unassigned__";

export function TaskFormDialog({
  open,
  onOpenChange,
  organizationId,
  projectId,
  task,
  onSaved,
}: TaskFormDialogProps) {
  const queryClient = useQueryClient();
  const { members } = useOrganizationContext();
  const isEditing = Boolean(task);
  const [serverError, setServerError] = React.useState<string | null>(null);

  const form = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: {
      title: task?.title ?? "",
      description: task?.description ?? "",
      status: task?.status ?? "todo",
      priority: task?.priority ?? "medium",
      assignee_id: task?.assignee_id ?? null,
      due_date: task?.due_date ? task.due_date.slice(0, 10) : "",
    },
  });

  const statusValue = useWatch({ control: form.control, name: "status" });
  const priorityValue = useWatch({ control: form.control, name: "priority" });
  const assigneeValue = useWatch({ control: form.control, name: "assignee_id" });
  const dueDateValue = useWatch({ control: form.control, name: "due_date" });

  React.useEffect(() => {
    if (open) {
      form.reset({
        title: task?.title ?? "",
        description: task?.description ?? "",
        status: task?.status ?? "todo",
        priority: task?.priority ?? "medium",
        assignee_id: task?.assignee_id ?? null,
        due_date: task?.due_date ? task.due_date.slice(0, 10) : "",
      });
    }
  }, [open, task, form]);

  const handleOpenChange = (nextOpen: boolean) => {
    setServerError(null);
    onOpenChange(nextOpen);
  };

  const mutation = useMutation({
    mutationFn: async (values: TaskFormValues) => {
      if (task) {
        const partial = buildTaskUpdatePayload(task, values);
        if (Object.keys(partial).length === 0) {
          return task;
        }
        return tasksApi.update(organizationId, projectId, task.id, partial);
      }

      const trimmedDesc = values.description?.trim();
      const dueDateIso = values.due_date?.trim()
        ? new Date(`${values.due_date.trim()}T12:00:00.000Z`).toISOString()
        : null;

      return tasksApi.create(organizationId, projectId, {
        title: values.title.trim(),
        ...(trimmedDesc ? { description: trimmedDesc } : {}),
        status: values.status,
        priority: values.priority,
        assignee_id: values.assignee_id || null,
        due_date: dueDateIso,
      });
    },
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({
        queryKey: ["organization", organizationId, "projects", projectId, "tasks"],
      });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.task(organizationId, projectId, saved.id),
      });
      await queryClient.invalidateQueries({
        queryKey: ["organization", organizationId, "activities"],
      });
      toast.success(
        isEditing ? `Task "${saved.title}" updated.` : `Task "${saved.title}" created.`
      );
      onOpenChange(false);
      onSaved?.(saved);
    },
    onError: (err) => {
      setServerError(
        getErrorMessage(
          err,
          isEditing ? "Failed to update task." : "Failed to create task."
        )
      );
    },
  });

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit task" : "Create task"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update task fields. Clearing description, assignee, or due date removes those values explicitly."
              : "Add a new task to this project."}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit((values) => {
            setServerError(null);
            mutation.mutate(values);
          })}
          className="space-y-4"
        >
          {serverError && (
            <div
              role="alert"
              className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]"
            >
              {serverError}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="task-title">Title</Label>
            <Input
              id="task-title"
              placeholder="Implement authentication middleware"
              hasError={Boolean(form.formState.errors.title)}
              {...form.register("title")}
            />
            {form.formState.errors.title && (
              <p className="text-xs text-[#D9485F]">
                {form.formState.errors.title.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="task-description">Description</Label>
            <Textarea
              id="task-description"
              placeholder="Acceptance criteria, links, or implementation notes..."
              {...form.register("description")}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="task-status">Status</Label>
              <Select
                value={statusValue}
                onValueChange={(val) =>
                  form.setValue("status", val as TaskStatus, {
                    shouldValidate: true,
                  })
                }
              >
                <SelectTrigger id="task-status">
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
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="task-priority">Priority</Label>
              <Select
                value={priorityValue}
                onValueChange={(val) =>
                  form.setValue("priority", val as TaskPriority, {
                    shouldValidate: true,
                  })
                }
              >
                <SelectTrigger id="task-priority">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="task-assignee">Assignee</Label>
              <Select
                value={assigneeValue || UNASSIGNED_VALUE}
                onValueChange={(val) =>
                  form.setValue(
                    "assignee_id",
                    val === UNASSIGNED_VALUE ? null : val,
                    { shouldValidate: true }
                  )
                }
              >
                <SelectTrigger id="task-assignee">
                  <SelectValue placeholder="Unassigned" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={UNASSIGNED_VALUE}>Unassigned</SelectItem>
                  {members.map((m) => (
                    <SelectItem key={m.user_id} value={m.user_id}>
                      {m.full_name} ({m.role})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="task-due-date">Due date</Label>
                {dueDateValue && (
                  <button
                    type="button"
                    onClick={() => form.setValue("due_date", "")}
                    className="text-[11px] font-medium text-[#0091FF] hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
              <Input
                id="task-due-date"
                type="date"
                {...form.register("due_date")}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={mutation.isPending}>
              {isEditing ? "Save changes" : "Create task"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
