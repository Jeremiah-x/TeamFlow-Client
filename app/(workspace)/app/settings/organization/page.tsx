"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { ErrorState } from "@/components/feedback/error-state";
import { CardListSkeleton } from "@/components/feedback/loading-skeleton";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { ACTIVE_ORG_STORAGE_KEY } from "@/features/auth/hooks/use-auth";
import { organizationsApi } from "@/features/organizations/api/organizations-api";
import { useOrganizationContext } from "@/features/organizations/hooks/use-organization-context";
import {
  updateOrganizationSchema,
  type UpdateOrganizationFormValues,
} from "@/features/organizations/schemas/organization-schemas";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { queryKeys } from "@/lib/query/query-keys";

export default function OrganizationSettingsPage() {
  const queryClient = useQueryClient();
  const {
    activeOrganizationId,
    activeOrganization,
    permissions,
    refetchOrganizations,
  } = useOrganizationContext();

  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(null);

  const orgQuery = useQuery({
    queryKey: queryKeys.organization(activeOrganizationId ?? "none"),
    queryFn: ({ signal }) =>
      organizationsApi.getById(activeOrganizationId!, signal),
    enabled: Boolean(activeOrganizationId),
  });

  const form = useForm<UpdateOrganizationFormValues>({
    resolver: zodResolver(updateOrganizationSchema),
    defaultValues: {
      name: activeOrganization?.name ?? "",
      slug: activeOrganization?.slug ?? "",
    },
  });

  React.useEffect(() => {
    if (orgQuery.data) {
      form.reset({
        name: orgQuery.data.name,
        slug: orgQuery.data.slug,
      });
    }
  }, [orgQuery.data, form]);

  const updateMutation = useMutation({
    mutationFn: (values: UpdateOrganizationFormValues) =>
      organizationsApi.update(activeOrganizationId!, {
        name: values.name.trim(),
        slug: values.slug.trim(),
      }),
    onSuccess: async (updated) => {
      setServerError(null);
      queryClient.setQueryData(queryKeys.organization(updated.id), updated);
      await queryClient.invalidateQueries({ queryKey: queryKeys.organizations });
      await queryClient.invalidateQueries({
        queryKey: ["organization", updated.id, "activities"],
      });
      await refetchOrganizations();
      toast.success("Organization settings updated.");
    },
    onError: (err) => {
      if (isApiError(err) && err.status === 409) {
        setServerError("Another organization is already using this slug.");
        return;
      }
      setServerError(getErrorMessage(err, "Failed to update organization."));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => organizationsApi.remove(activeOrganizationId!),
    onSuccess: async () => {
      setDeleteOpen(false);
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(ACTIVE_ORG_STORAGE_KEY);
      }
      queryClient.removeQueries({
        queryKey: ["organization", activeOrganizationId!],
      });
      await queryClient.invalidateQueries({ queryKey: queryKeys.organizations });
      await refetchOrganizations();
      toast.success("Organization deleted.");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to delete organization."));
    },
  });

  if (!activeOrganizationId) {
    return (
      <ErrorState message="Select or create an organization to manage organization settings." />
    );
  }

  if (orgQuery.isPending) {
    return <CardListSkeleton rows={2} />;
  }

  if (orgQuery.isError) {
    return (
      <ErrorState
        message={getErrorMessage(orgQuery.error)}
        status={isApiError(orgQuery.error) ? orgQuery.error.status : undefined}
        onRetry={() => void orgQuery.refetch()}
      />
    );
  }

  return (
    <div className="max-w-2xl space-y-6">
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Workspace details</CardTitle>
            <CardDescription>
              Update the display name and URL slug for{" "}
              <span className="font-medium text-[#20334D]">
                {orgQuery.data?.name}
              </span>
              .
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {serverError && (
            <div
              role="alert"
              className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-xs text-[#B91C1C]"
            >
              {serverError}
            </div>
          )}

          <form
            onSubmit={form.handleSubmit((values) => {
              setServerError(null);
              updateMutation.mutate(values);
            })}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="org-settings-name">Organization name</Label>
              <Input
                id="org-settings-name"
                disabled={!permissions.canUpdateOrganization}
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
              <Label htmlFor="org-settings-slug">Organization slug</Label>
              <Input
                id="org-settings-slug"
                disabled={!permissions.canUpdateOrganization}
                hasError={Boolean(form.formState.errors.slug)}
                {...form.register("slug")}
              />
              {form.formState.errors.slug && (
                <p className="text-xs text-[#D9485F]">
                  {form.formState.errors.slug.message}
                </p>
              )}
            </div>

            {permissions.canUpdateOrganization ? (
              <div className="pt-2">
                <Button type="submit" loading={updateMutation.isPending}>
                  Save changes
                </Button>
              </div>
            ) : (
              <p className="text-xs text-[#718096]">
                You have read-only access to organization settings.
              </p>
            )}
          </form>
        </CardContent>
      </Card>

      {permissions.canDeleteOrganization && (
        <Card className="border-[#FECACA]">
          <CardHeader>
            <div>
              <CardTitle className="text-[#B91C1C]">Danger zone</CardTitle>
              <CardDescription>
                Permanently delete this organization and all of its data.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-relaxed text-[#718096] max-w-md">
              Deleting <strong>{orgQuery.data?.name}</strong> permanently
              cascades and removes all members, invitations, projects, tasks,
              comments, and activity history. This action cannot be undone.
            </p>
            <Button
              variant="danger"
              onClick={() => setDeleteOpen(true)}
              className="shrink-0"
            >
              <Trash2 className="h-4 w-4" />
              Delete organization
            </Button>
          </CardContent>
        </Card>
      )}

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete organization"
        description={`Are you sure you want to permanently delete "${orgQuery.data?.name}"? All projects, tasks, comments, memberships, invitations, and activity logs in this organization will be permanently deleted.`}
        confirmLabel="Delete organization"
        loading={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate()}
      />
    </div>
  );
}
