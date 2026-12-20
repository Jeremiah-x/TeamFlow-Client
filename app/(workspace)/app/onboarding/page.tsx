"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Building2, Mail } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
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
  createOrganizationSchema,
  type CreateOrganizationFormValues,
} from "@/features/organizations/schemas/organization-schemas";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { queryKeys } from "@/lib/query/query-keys";
import { slugifyName, suggestSlugVariant } from "@/lib/utils/format";

export default function OnboardingPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { refetchOrganizations, switchOrganization } = useOrganizationContext();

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
  const slugValue = useWatch({ control: form.control, name: "slug" });

  React.useEffect(() => {
    if (!slugTouched) {
      form.setValue("slug", slugifyName(nameValue), { shouldValidate: false });
    }
  }, [nameValue, slugTouched, form]);

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null);
    setSuggestedSlug(null);

    try {
      const org = await organizationsApi.create({
        name: values.name.trim(),
        slug: values.slug.trim(),
      });
      if (typeof window !== "undefined") {
        window.localStorage.setItem(ACTIVE_ORG_STORAGE_KEY, org.id);
      }
      await queryClient.invalidateQueries({ queryKey: queryKeys.organizations });
      await refetchOrganizations();
      await switchOrganization(org.id);
      toast.success(`Workspace "${org.name}" is ready.`);
      router.replace("/app");
    } catch (error) {
      if (isApiError(error) && error.status === 409) {
        const candidate = suggestSlugVariant(values.slug.trim());
        setSuggestedSlug(candidate);
        setServerError(
          "An organization with this slug already exists. Try another slug."
        );
        return;
      }
      setServerError(getErrorMessage(error, "Failed to create workspace."));
    }
  });

  return (
    <div className="mx-auto max-w-lg py-8">
      <Card>
        <CardHeader>
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF5FF] text-[#0091FF]">
              <Building2 className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <CardTitle className="text-xl">Create your workspace</CardTitle>
              <CardDescription className="mt-1 leading-relaxed">
                A workspace represents your organization or team. Projects,
                tasks, members, and activity feeds live inside a workspace.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          {serverError && (
            <div
              role="alert"
              className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-xs text-[#B91C1C]"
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
                  className="mt-1 font-semibold text-[#0091FF] hover:underline cursor-pointer"
                >
                  Use suggested variation: {suggestedSlug}
                </button>
              )}
            </div>
          )}

          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="onboard-name">Organization name</Label>
              <Input
                id="onboard-name"
                placeholder="Acme Studio"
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
              <Label htmlFor="onboard-slug">Organization slug</Label>
              <Input
                id="onboard-slug"
                placeholder="acme-studio"
                hasError={Boolean(form.formState.errors.slug)}
                {...form.register("slug", {
                  onChange: () => setSlugTouched(true),
                })}
              />
              <p className="text-[11px] text-[#718096]">
                Preview: <span className="font-mono text-[#113264]">/{slugValue || "your-slug"}</span> — lowercase letters, digits, and hyphens.
              </p>
              {form.formState.errors.slug && (
                <p className="text-xs text-[#D9485F]">
                  {form.formState.errors.slug.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full"
              size="lg"
              loading={form.formState.isSubmitting}
            >
              Create workspace
            </Button>
          </form>

          <div className="border-t border-[#E4EAF2] pt-4 text-center">
            <Link
              href="/invite/accept"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0091FF] hover:underline"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>I have an invitation</span>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
