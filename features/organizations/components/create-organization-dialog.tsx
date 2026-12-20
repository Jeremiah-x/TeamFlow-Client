"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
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
import { Input, Label } from "@/components/ui/input";
import { organizationsApi } from "@/features/organizations/api/organizations-api";
import {
  createOrganizationSchema,
  type CreateOrganizationFormValues,
} from "@/features/organizations/schemas/organization-schemas";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { slugifyName, suggestSlugVariant } from "@/lib/utils/format";
import type { OrganizationResponseDTO } from "@/types/api";

interface CreateOrganizationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (org: OrganizationResponseDTO) => void | Promise<void>;
}

export function CreateOrganizationDialog({
  open,
  onOpenChange,
  onCreated,
}: CreateOrganizationDialogProps) {
  const [slugTouched, setSlugTouched] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [suggestedSlug, setSuggestedSlug] = React.useState<string | null>(null);

  const form = useForm<CreateOrganizationFormValues>({
    resolver: zodResolver(createOrganizationSchema),
    defaultValues: {
      name: "",
      slug: "",
    },
  });

  const nameValue = useWatch({ control: form.control, name: "name" });

  React.useEffect(() => {
    if (!slugTouched) {
      form.setValue("slug", slugifyName(nameValue), { shouldValidate: false });
    }
  }, [nameValue, slugTouched, form]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      form.reset({ name: "", slug: "" });
      setSlugTouched(false);
      setServerError(null);
      setSuggestedSlug(null);
    }
    onOpenChange(nextOpen);
  };

  const handleSubmit = form.handleSubmit(async (values) => {
    setServerError(null);
    setSuggestedSlug(null);

    try {
      const created = await organizationsApi.create({
        name: values.name.trim(),
        slug: values.slug.trim(),
      });
      toast.success(`Workspace "${created.name}" created.`);
      handleOpenChange(false);
      await onCreated?.(created);
    } catch (error) {
      if (isApiError(error) && error.status === 409) {
        const candidate = suggestSlugVariant(values.slug.trim());
        setSuggestedSlug(candidate);
        setServerError(
          "This organization slug is already taken. Try a different slug."
        );
        return;
      }
      setServerError(getErrorMessage(error, "Failed to create workspace."));
    }
  });

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create workspace</DialogTitle>
          <DialogDescription>
            Create a new organization workspace to organize projects, tasks, and
            team members. You will be added as an administrator.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {serverError && (
            <div
              role="alert"
              className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]"
            >
              <p>{serverError}</p>
              {suggestedSlug && (
                <button
                  type="button"
                  onClick={() => {
                    setSlugTouched(true);
                    form.setValue("slug", suggestedSlug, {
                      shouldValidate: true,
                    });
                    setServerError(null);
                    setSuggestedSlug(null);
                  }}
                  className="mt-1 font-medium text-[#0091FF] hover:underline cursor-pointer"
                >
                  Use suggested variation: {suggestedSlug}
                </button>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="create-org-name">Organization name</Label>
            <Input
              id="create-org-name"
              placeholder="Acme Technologies"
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
            <Label htmlFor="create-org-slug">Workspace slug</Label>
            <Input
              id="create-org-slug"
              placeholder="acme-technologies"
              hasError={Boolean(form.formState.errors.slug)}
              {...form.register("slug", {
                onChange: () => setSlugTouched(true),
              })}
            />
            <p className="text-[11px] text-[#718096]">
              Lowercase letters, numbers, and hyphens only.
            </p>
            {form.formState.errors.slug && (
              <p className="text-xs text-[#D9485F]">
                {form.formState.errors.slug.message}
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
            <Button type="submit" loading={form.formState.isSubmitting}>
              Create workspace
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
