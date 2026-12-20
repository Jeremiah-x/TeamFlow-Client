"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { authApi } from "@/features/auth/api/auth-api";
import { useAuth } from "@/features/auth/hooks/use-auth";
import {
  updateProfileSchema,
  type UpdateProfileFormValues,
} from "@/features/auth/schemas/auth-schemas";
import { getErrorMessage } from "@/lib/api/errors";
import { queryKeys } from "@/lib/query/query-keys";
import { formatShortDate } from "@/lib/utils/format";

export default function ProfileSettingsPage() {
  const queryClient = useQueryClient();
  const { user, refetchSession } = useAuth();

  const form = useForm<UpdateProfileFormValues>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      full_name: user?.full_name ?? "",
    },
  });

  React.useEffect(() => {
    if (user) {
      form.reset({ full_name: user.full_name });
    }
  }, [user, form]);

  const mutation = useMutation({
    mutationFn: (values: UpdateProfileFormValues) =>
      authApi.updateProfile({ full_name: values.full_name.trim() }),
    onSuccess: async (updated) => {
      queryClient.setQueryData(queryKeys.profile, updated);
      await refetchSession();
      toast.success("Profile updated.");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to update profile."));
    },
  });

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <div className="flex items-center gap-3.5">
          <Avatar name={user?.full_name ?? user?.email} size="lg" tone="navy" />
          <div>
            <CardTitle>Personal profile</CardTitle>
            <CardDescription>
              Update your display name shown across tasks, comments, and
              activity feeds.
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <form
          onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="profile-full-name">Full name</Label>
            <Input
              id="profile-full-name"
              hasError={Boolean(form.formState.errors.full_name)}
              {...form.register("full_name")}
            />
            {form.formState.errors.full_name && (
              <p className="text-xs text-[#D9485F]">
                {form.formState.errors.full_name.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="profile-email">Email address</Label>
            <Input
              id="profile-email"
              value={user?.email ?? ""}
              disabled
              readOnly
            />
            <p className="text-[11px] text-[#718096]">
              Email changes are not supported by the current API.
            </p>
          </div>

          {user?.created_at && (
            <p className="text-xs text-[#718096]">
              Account created {formatShortDate(user.created_at)}.
            </p>
          )}

          <div className="pt-2">
            <Button type="submit" loading={mutation.isPending}>
              Save changes
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
