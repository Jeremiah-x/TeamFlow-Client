"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, MailCheck } from "lucide-react";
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
import { ACTIVE_ORG_STORAGE_KEY, useAuth } from "@/features/auth/hooks/use-auth";
import { invitationsApi } from "@/features/invitations/api/invitations-api";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { queryKeys } from "@/lib/query/query-keys";

function describeInvitationError(error: unknown): string {
  if (!isApiError(error)) {
    return getErrorMessage(error, "Unable to accept this invitation.");
  }
  switch (error.status) {
    case 400:
      return "This invitation token is invalid or has expired.";
    case 403:
      return "Your signed-in email address does not match the email address on this invitation.";
    case 404:
      return "Invitation not found. Please check the link or request a new invitation.";
    case 409:
      return error.message || "This invitation has already been accepted or revoked, or you are already a member.";
    default:
      return getErrorMessage(error);
  }
}

export default function AcceptInvitationPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { user, isAuthenticated, isLoading } = useAuth();

  const initialToken = searchParams.get("token") ?? "";
  const [tokenOverride, setTokenOverride] = React.useState<string | null>(null);
  const token = tokenOverride ?? initialToken;
  const setToken = (val: string) => setTokenOverride(val);
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [acceptedOrgId, setAcceptedOrgId] = React.useState<string | null>(null);

  const currentReturnUrl = token.trim()
    ? `/invite/accept?token=${encodeURIComponent(token.trim())}`
    : "/invite/accept";

  const handleAccept = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = token.trim();
    if (!trimmed) {
      setErrorMessage("Please enter an invitation token.");
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);
    try {
      const membership = await invitationsApi.accept({ token: trimmed });
      if (typeof window !== "undefined") {
        window.localStorage.setItem(
          ACTIVE_ORG_STORAGE_KEY,
          membership.organization_id
        );
      }
      setAcceptedOrgId(membership.organization_id);
      await queryClient.invalidateQueries({ queryKey: queryKeys.organizations });
      toast.success("Invitation accepted! Entering workspace...");
      router.replace("/app");
    } catch (err) {
      setErrorMessage(describeInvitationError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-10">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF5FF] text-[#0091FF]">
              <MailCheck className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <CardTitle>Accept organization invitation</CardTitle>
              <CardDescription className="mt-1">
                Join an existing TeamFlow workspace using your invitation token.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {acceptedOrgId ? (
            <div className="rounded-xl border border-[#C6F0D8] bg-[#ECFDF5] p-4 text-center space-y-2">
              <CheckCircle2 className="mx-auto h-7 w-7 text-[#16A36A]" />
              <p className="text-sm font-semibold text-[#113264]">
                You&apos;ve joined the organization!
              </p>
              <Button onClick={() => router.replace("/app")} className="w-full">
                Continue to dashboard
              </Button>
            </div>
          ) : isLoading ? (
            <p className="text-sm text-[#718096]">Checking your session...</p>
          ) : !isAuthenticated ? (
            <div className="space-y-4">
              <div className="rounded-lg border border-[#CBE5FF] bg-[#EAF5FF] px-3.5 py-3 text-xs leading-relaxed text-[#113264]">
                Sign in or create an account with the invited email address to
                accept this invitation. Your invitation token will be preserved.
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="invite-token-preview">Invitation token</Label>
                <Input
                  id="invite-token-preview"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Paste your invitation token"
                />
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Link
                  href={`/login?next=${encodeURIComponent(currentReturnUrl)}`}
                  className="inline-flex h-10 flex-1 items-center justify-center rounded-lg bg-[#0091FF] px-4 text-sm font-medium text-white hover:bg-[#007EE0]"
                >
                  Sign in to accept
                </Link>
                <Link
                  href={`/register?next=${encodeURIComponent(currentReturnUrl)}`}
                  className="inline-flex h-10 flex-1 items-center justify-center rounded-lg border border-[#E4EAF2] bg-white px-4 text-sm font-medium text-[#113264] hover:bg-[#F5F8FC]"
                >
                  Create account
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleAccept} className="space-y-4">
              <div className="rounded-lg bg-[#F5F8FC] px-3 py-2 text-xs text-[#718096]">
                Signed in as{" "}
                <span className="font-semibold text-[#113264]">
                  {user?.email}
                </span>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-xs text-[#B91C1C]"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="invite-token">Invitation token</Label>
                <Input
                  id="invite-token"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Paste invitation token"
                  required
                />
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  type="submit"
                  className="flex-1"
                  loading={submitting}
                >
                  Accept invitation
                </Button>
                <Link
                  href="/app"
                  className="inline-flex h-9 items-center justify-center rounded-lg border border-[#E4EAF2] bg-white px-4 text-sm font-medium text-[#20334D] hover:bg-[#F5F8FC]"
                >
                  Back to workspace
                </Link>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
