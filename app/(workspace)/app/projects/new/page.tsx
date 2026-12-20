"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ErrorState } from "@/components/feedback/error-state";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { useOrganizationContext } from "@/features/organizations/hooks/use-organization-context";
import { projectsApi } from "@/features/projects/api/projects-api";
import {
  projectSchema,
  type ProjectFormValues,
} from "@/features/projects/schemas/project-schemas";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { queryKeys } from "@/lib/query/query-keys";

export default function NewProjectPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { activeOrganizationId, activeOrganization, permissions, isLoadingRole } =
    useOrganizationContext();
  const [serverError, setServerError] = React.useState<string | null>(null);

  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: { name: "", description: "" },
  });

  const mutation = useMutation({
    mutationFn: (values: ProjectFormValues) =>
      projectsApi.create(activeOrganizationId!, {
        name: values.name.trim(),
        description: values.description?.trim() ?? "",
      }),
    onSuccess: async (created) => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.projects(activeOrganizationId!),
      });
      await queryClient.invalidateQueries({
        queryKey: ["organization", activeOrganizationId!, "activities"],
      });
      toast.success(`Project "${created.name}" created.`);
      router.replace(`/app/projects/${created.id}`);
    },
    onError: (err) => {
      if (isApiError(err) && err.status === 409) {
        setServerError(
          "A project with this name already exists in this organization."
        );
        return;
      }
      setServerError(getErrorMessage(err, "Failed to create project."));
    },
  });

  if (!isLoadingRole && !permissions.canCreateProject) {
    return (
      <ErrorState
        status={403}
        message="You do not have permission to create projects in this organization."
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

  return (
    <div className="max-w-xl space-y-5">
      <Link
        href="/app/projects"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#718096] hover:text-[#113264]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to projects</span>
      </Link>

      <Card>
        <CardHeader>
          <div>
            <CardTitle className="text-xl">Create project</CardTitle>
            <CardDescription>
              Create a new project inside {activeOrganization?.name}.
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {serverError && (
            <div
              role="alert"
              className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]"
            >
              {serverError}
            </div>
          )}

          <form
            onSubmit={form.handleSubmit((values) => {
              setServerError(null);
              mutation.mutate(values);
            })}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="new-project-name">Project name</Label>
              <Input
                id="new-project-name"
                placeholder="Mobile App"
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
              <Label htmlFor="new-project-desc">Description (optional)</Label>
              <Textarea
                id="new-project-desc"
                placeholder="Describe the project scope..."
                hasError={Boolean(form.formState.errors.description)}
                {...form.register("description")}
              />
              {form.formState.errors.description && (
                <p className="text-xs text-[#D9485F]">
                  {form.formState.errors.description.message}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Link
                href="/app/projects"
                className="inline-flex h-9 items-center rounded-lg border border-[#E4EAF2] bg-white px-4 text-sm font-medium text-[#20334D] hover:bg-[#F5F8FC]"
              >
                Cancel
              </Link>
              <Button type="submit" loading={mutation.isPending}>
                Create project
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
