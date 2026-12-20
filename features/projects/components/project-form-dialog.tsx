"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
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
import { projectsApi } from "@/features/projects/api/projects-api";
import {
  projectSchema,
  type ProjectFormValues,
} from "@/features/projects/schemas/project-schemas";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { queryKeys } from "@/lib/query/query-keys";
import type { ProjectResponseDTO } from "@/types/api";

interface ProjectFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organizationId: string;
  project?: ProjectResponseDTO | null;
  onSaved?: (project: ProjectResponseDTO) => void;
}

export function ProjectFormDialog({
  open,
  onOpenChange,
  organizationId,
  project,
  onSaved,
}: ProjectFormDialogProps) {
  const queryClient = useQueryClient();
  const isEditing = Boolean(project);
  const [serverError, setServerError] = React.useState<string | null>(null);

  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      name: project?.name ?? "",
      description: project?.description ?? "",
    },
  });

  React.useEffect(() => {
    if (open) {
      form.reset({
        name: project?.name ?? "",
        description: project?.description ?? "",
      });
    }
  }, [open, project, form]);

  const handleOpenChange = (nextOpen: boolean) => {
    setServerError(null);
    onOpenChange(nextOpen);
  };

  const mutation = useMutation({
    mutationFn: (values: ProjectFormValues) => {
      if (project) {
        return projectsApi.update(organizationId, project.id, {
          name: values.name.trim(),
          description: values.description?.trim() ?? "",
        });
      }
      return projectsApi.create(organizationId, {
        name: values.name.trim(),
        description: values.description?.trim() ?? "",
      });
    },
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.projects(organizationId),
      });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.project(organizationId, saved.id),
      });
      await queryClient.invalidateQueries({
        queryKey: ["organization", organizationId, "activities"],
      });
      toast.success(
        isEditing
          ? `Project "${saved.name}" updated.`
          : `Project "${saved.name}" created.`
      );
      onOpenChange(false);
      onSaved?.(saved);
    },
    onError: (err) => {
      if (isApiError(err) && err.status === 409) {
        setServerError(
          "A project with this name already exists in the organization."
        );
        return;
      }
      setServerError(
        getErrorMessage(
          err,
          isEditing ? "Failed to update project." : "Failed to create project."
        )
      );
    },
  });

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit project" : "Create project"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update this project's name and description."
              : "Add a new project to organize tasks and collaborate with your team."}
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
            <Label htmlFor="project-name">Project name</Label>
            <Input
              id="project-name"
              placeholder="Website Redesign"
              hasError={Boolean(form.formState.errors.name)}
              {...form.register("name")}
            />
            {form.formState.errors.name && (
              <p className="text-xs text-[#D9485F]">
                {form.formState.errors.name.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="project-description">
              Description <span className="text-[#718096]">(optional)</span>
            </Label>
            <Textarea
              id="project-description"
              placeholder="Goals, deliverables, or scope for this project..."
              hasError={Boolean(form.formState.errors.description)}
              {...form.register("description")}
            />
            {form.formState.errors.description && (
              <p className="text-xs text-[#D9485F]">
                {form.formState.errors.description.message}
              </p>
            )}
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
              {isEditing ? "Save changes" : "Create project"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
