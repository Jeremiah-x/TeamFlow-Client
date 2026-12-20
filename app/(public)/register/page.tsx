"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Lock, Mail, User } from "lucide-react";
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
  registerSchema,
  type RegisterFormValues,
} from "@/features/auth/schemas/auth-schemas";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { useHydrated } from "@/lib/hooks/use-hydrated";

export default function RegisterPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isHydrated = useHydrated();
  const { isAuthenticated, isLoading } = useAuth();

  const [showPassword, setShowPassword] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  const nextParam = searchParams.get("next");

  React.useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace(
        nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")
          ? nextParam
          : "/app"
      );
    }
  }, [isLoading, isAuthenticated, nextParam, router]);

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      full_name: "",
      email: "",
      password: "",
      confirm_password: "",
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      await authApi.register({
        full_name: values.full_name.trim(),
        email: values.email.trim(),
        password: values.password,
      });

      form.reset({
        full_name: "",
        email: "",
        password: "",
        confirm_password: "",
      });
      toast.success("Account created. Sign in to continue.");

      const params = new URLSearchParams({ registered: "1" });
      if (nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")) {
        params.set("next", nextParam);
      }
      router.replace(`/login?${params.toString()}`);
    } catch (error) {
      if (isApiError(error) && error.status === 409) {
        setFormError("An account with this email is already registered.");
        return;
      }
      setFormError(
        getErrorMessage(error, "Unable to create account. Please try again.")
      );
    }
  });

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-10">
      <Card className="w-full max-w-md">
        <CardHeader className="pb-2">
          <div>
            <CardTitle className="text-xl">Create your account</CardTitle>
            <CardDescription className="mt-1">
              Get started with TeamFlow and launch your first workspace.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          {formError && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-xs text-[#B91C1C]"
            >
              {formError}
            </div>
          )}

          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="reg-name">Full name</Label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#718096]" />
                <Input
                  id="reg-name"
                  autoComplete="name"
                  placeholder="John Doe"
                  className="pl-9"
                  hasError={Boolean(form.formState.errors.full_name)}
                  {...form.register("full_name")}
                />
              </div>
              {form.formState.errors.full_name && (
                <p className="text-xs text-[#D9485F]">
                  {form.formState.errors.full_name.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reg-email">Work email</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#718096]" />
                <Input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  placeholder="john@company.com"
                  className="pl-9"
                  hasError={Boolean(form.formState.errors.email)}
                  {...form.register("email")}
                />
              </div>
              {form.formState.errors.email && (
                <p className="text-xs text-[#D9485F]">
                  {form.formState.errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reg-password">Password</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#718096]" />
                <Input
                  id="reg-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Minimum 8 characters"
                  className="pl-9 pr-10"
                  hasError={Boolean(form.formState.errors.password)}
                  {...form.register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-2 rounded p-1 text-[#718096] hover:text-[#113264] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {form.formState.errors.password && (
                <p className="text-xs text-[#D9485F]">
                  {form.formState.errors.password.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reg-confirm">Confirm password</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#718096]" />
                <Input
                  id="reg-confirm"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  className="pl-9"
                  hasError={Boolean(form.formState.errors.confirm_password)}
                  {...form.register("confirm_password")}
                />
              </div>
              {form.formState.errors.confirm_password && (
                <p className="text-xs text-[#D9485F]">
                  {form.formState.errors.confirm_password.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full"
              size="lg"
              disabled={!isHydrated}
              loading={form.formState.isSubmitting}
            >
              Create account
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-[#718096]">
            Already have an account?{" "}
            <Link
              href={
                nextParam
                  ? `/login?next=${encodeURIComponent(nextParam)}`
                  : "/login"
              }
              className="font-semibold text-[#0091FF] hover:underline"
            >
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
