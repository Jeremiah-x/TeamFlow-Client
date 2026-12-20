"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { ShieldAlert } from "lucide-react";
import { useForm } from "react-hook-form";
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
import { authApi } from "@/features/auth/api/auth-api";
import { useAuth } from "@/features/auth/hooks/use-auth";
import {
  changePasswordSchema,
  type ChangePasswordFormValues,
} from "@/features/auth/schemas/auth-schemas";
import { getErrorMessage, isApiError } from "@/lib/api/errors";

export default function SecuritySettingsPage() {
  const { clearLocalSession } = useAuth();
  const [serverError, setServerError] = React.useState<string | null>(null);

  const form = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      current_password: "",
      new_password: "",
      confirm_new_password: "",
    },
  });

  const mutation = useMutation({
    mutationFn: (values: ChangePasswordFormValues) =>
      authApi.changePassword({
        current_password: values.current_password,
        new_password: values.new_password,
      }),
    onSuccess: () => {
      form.reset();
      toast.success(
        "Password updated. All sessions were revoked — please sign in again."
      );
      clearLocalSession("/login?passwordChanged=1");
    },
    onError: (err) => {
      if (isApiError(err) && err.status === 401) {
        setServerError("Your current password is incorrect.");
        return;
      }
      setServerError(getErrorMessage(err, "Failed to update password."));
    },
  });

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <div>
          <CardTitle>Password &amp; security</CardTitle>
          <CardDescription>
            Update your account password. Changing your password revokes all
            active refresh tokens across devices.
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="flex items-start gap-2.5 rounded-lg border border-[#CBE5FF] bg-[#EAF5FF] px-3.5 py-3 text-xs text-[#113264]">
          <ShieldAlert className="h-4 w-4 text-[#0091FF] shrink-0 mt-0.5" />
          <span>
            For your security, updating your password invalidates all existing
            refresh tokens and signs you out so you can re-authenticate with the
            new password.
          </span>
        </div>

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
            mutation.mutate(values);
          })}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="sec-current-pw">Current password</Label>
            <Input
              id="sec-current-pw"
              type="password"
              autoComplete="current-password"
              hasError={Boolean(form.formState.errors.current_password)}
              {...form.register("current_password")}
            />
            {form.formState.errors.current_password && (
              <p className="text-xs text-[#D9485F]">
                {form.formState.errors.current_password.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sec-new-pw">New password</Label>
            <Input
              id="sec-new-pw"
              type="password"
              autoComplete="new-password"
              hasError={Boolean(form.formState.errors.new_password)}
              {...form.register("new_password")}
            />
            {form.formState.errors.new_password && (
              <p className="text-xs text-[#D9485F]">
                {form.formState.errors.new_password.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sec-confirm-pw">Confirm new password</Label>
            <Input
              id="sec-confirm-pw"
              type="password"
              autoComplete="new-password"
              hasError={Boolean(form.formState.errors.confirm_new_password)}
              {...form.register("confirm_new_password")}
            />
            {form.formState.errors.confirm_new_password && (
              <p className="text-xs text-[#D9485F]">
                {form.formState.errors.confirm_new_password.message}
              </p>
            )}
          </div>

          <div className="pt-2">
            <Button type="submit" loading={mutation.isPending}>
              Update password
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
