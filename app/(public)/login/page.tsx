"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";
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
  loginSchema,
  type LoginFormValues,
} from "@/features/auth/schemas/auth-schemas";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { useHydrated } from "@/lib/hooks/use-hydrated";

function sanitizeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/app";
  }
  return raw;
}

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isHydrated = useHydrated();
  const { isAuthenticated, isLoading, refetchSession } = useAuth();

  const [showPassword, setShowPassword] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  const nextPath = sanitizeNextPath(searchParams.get("next"));
  const justRegistered = searchParams.get("registered") === "1";
  const passwordChanged = searchParams.get("passwordChanged") === "1";

  React.useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace(nextPath);
    }
  }, [isLoading, isAuthenticated, nextPath, router]);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      await authApi.login({
        email: values.email.trim(),
        password: values.password,
      });
      await refetchSession();
      toast.success("Welcome back to TeamFlow.");
      router.replace(nextPath);
    } catch (error) {
      if (isApiError(error) && error.status === 401) {
        setFormError("Email or password is incorrect.");
        return;
      }
      setFormError(getErrorMessage(error, "Unable to sign in. Please try again."));
    }
  });

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-10">
      <Card className="w-full max-w-md">
        <CardHeader className="pb-2">
          <div>
            <CardTitle className="text-xl">Sign in to TeamFlow</CardTitle>
            <CardDescription className="mt-1">
              Enter your credentials to access your organization workspaces.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          {justRegistered && (
            <div className="mb-4 rounded-lg border border-[#C6F0D8] bg-[#ECFDF5] px-3 py-2.5 text-xs text-[#15803D]">
              Account created successfully. Please sign in with your email and
              password.
            </div>
          )}
          {passwordChanged && (
            <div className="mb-4 rounded-lg border border-[#CBE5FF] bg-[#EAF5FF] px-3 py-2.5 text-xs text-[#0070CC]">
              Your password was updated and all sessions were revoked. Sign in
              again with your new password.
            </div>
          )}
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
              <Label htmlFor="login-email">Email address</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#718096]" />
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@company.com"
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
              <Label htmlFor="login-password">Password</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#718096]" />
                <Input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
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

            <Button
              type="submit"
              className="w-full"
              size="lg"
              disabled={!isHydrated}
              loading={form.formState.isSubmitting}
            >
              Sign in
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-[#718096]">
            Don&apos;t have an account?{" "}
            <Link
              href={
                nextPath !== "/app"
                  ? `/register?next=${encodeURIComponent(nextPath)}`
                  : "/register"
              }
              className="font-semibold text-[#0091FF] hover:underline"
            >
              Create account
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
