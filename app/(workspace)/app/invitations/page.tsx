"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Mail, Send, Trash2 } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { CardListSkeleton } from "@/components/feedback/loading-skeleton";
import { Badge, RoleBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { invitationsApi } from "@/features/invitations/api/invitations-api";
import {
  inviteMemberSchema,
  type InviteMemberFormValues,
} from "@/features/invitations/schemas/invitation-schemas";
import { useOrganizationContext } from "@/features/organizations/hooks/use-organization-context";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { queryKeys } from "@/lib/query/query-keys";
import { formatShortDate } from "@/lib/utils/format";
import type {
  CreateInvitationResponseDTO,
  InvitationResponseDTO,
  OrganizationRole,
} from "@/types/api";

function getInvitationState(inv: InvitationResponseDTO): {
  label: string;
  tone: "success" | "danger" | "warning" | "blue";
  isActive: boolean;
} {
  if (inv.accepted_at) {
    return { label: "Accepted", tone: "success", isActive: false };
  }
  if (inv.revoked_at) {
    return { label: "Revoked", tone: "danger", isActive: false };
  }
  if (new Date(inv.expires_at).getTime() <= Date.now()) {
    return { label: "Expired", tone: "warning", isActive: false };
  }
  return { label: "Pending", tone: "blue", isActive: true };
}

export default function InvitationsPage() {
  const queryClient = useQueryClient();
  const { activeOrganizationId, activeOrganization, permissions, isLoadingRole } =
    useOrganizationContext();

  const [revokingInvitation, setRevokingInvitation] =
    React.useState<InvitationResponseDTO | null>(null);
  const [devLastInvitation, setDevLastInvitation] =
    React.useState<CreateInvitationResponseDTO | null>(null);
  const [inviteError, setInviteError] = React.useState<string | null>(null);

  const isDev = process.env.NODE_ENV !== "production";

  const form = useForm<InviteMemberFormValues>({
    resolver: zodResolver(inviteMemberSchema),
    defaultValues: {
      email: "",
      role: "member",
    },
  });

  const roleValue = useWatch({ control: form.control, name: "role" });

  const invitationsQuery = useQuery({
    queryKey: queryKeys.invitations(activeOrganizationId ?? "none"),
    queryFn: ({ signal }) =>
      invitationsApi.list(activeOrganizationId!, signal),
    enabled: Boolean(activeOrganizationId && permissions.canManageInvitations),
  });

  const createMutation = useMutation({
    mutationFn: (values: InviteMemberFormValues) =>
      invitationsApi.create(activeOrganizationId!, {
        email: values.email.trim(),
        role: values.role,
      }),
    onSuccess: async (created) => {
      setInviteError(null);
      form.reset({ email: "", role: "member" });
      if (isDev && created.token) {
        setDevLastInvitation(created);
      } else {
        setDevLastInvitation(null);
      }
      await queryClient.invalidateQueries({
        queryKey: queryKeys.invitations(activeOrganizationId!),
      });
      await queryClient.invalidateQueries({
        queryKey: ["organization", activeOrganizationId!, "activities"],
      });

      if (created.delivery_status === "deferred") {
        toast.success(
          `Invitation created for ${created.email} (email delivery is deferred).`
        );
      } else {
        toast.success(`Invitation created for ${created.email}.`);
      }
    },
    onError: (err) => {
      if (isApiError(err) && err.status === 409) {
        setInviteError(
          err.message ||
            "An active invitation or membership already exists for this email."
        );
        return;
      }
      setInviteError(getErrorMessage(err, "Failed to create invitation."));
    },
  });

  const revokeMutation = useMutation({
    mutationFn: (invitationId: string) =>
      invitationsApi.revoke(activeOrganizationId!, invitationId),
    onSuccess: async () => {
      setRevokingInvitation(null);
      await queryClient.invalidateQueries({
        queryKey: queryKeys.invitations(activeOrganizationId!),
      });
      await queryClient.invalidateQueries({
        queryKey: ["organization", activeOrganizationId!, "activities"],
      });
      toast.success("Invitation revoked.");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to revoke invitation."));
    },
  });

  if (!isLoadingRole && !permissions.canManageInvitations) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight text-[#113264]">
          Invitations
        </h1>
        <ErrorState
          status={403}
          message="Only organization administrators can create, view, or revoke invitations."
        />
      </div>
    );
  }

  const invitations = invitationsQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#113264]">
          Invitations
        </h1>
        <p className="mt-1 text-sm text-[#718096]">
          Invite teammates to join{" "}
          <span className="font-medium text-[#20334D]">
            {activeOrganization?.name}
          </span>{" "}
          and manage pending invitations.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Send invitation</CardTitle>
            <CardDescription>
              Invited users must sign in with the matching email address to
              accept.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {inviteError && (
            <div
              role="alert"
              className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-xs text-[#B91C1C]"
            >
              {inviteError}
            </div>
          )}

          <form
            onSubmit={form.handleSubmit((values) =>
              createMutation.mutate(values)
            )}
            className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end"
          >
            <div className="sm:col-span-6 space-y-1.5">
              <Label htmlFor="invite-email">Email address</Label>
              <Input
                id="invite-email"
                type="email"
                placeholder="teammate@company.com"
                hasError={Boolean(form.formState.errors.email)}
                {...form.register("email")}
              />
              {form.formState.errors.email && (
                <p className="text-xs text-[#D9485F]">
                  {form.formState.errors.email.message}
                </p>
              )}
            </div>

            <div className="sm:col-span-3 space-y-1.5">
              <Label htmlFor="invite-role">Role</Label>
              <Select
                value={roleValue}
                onValueChange={(val) =>
                  form.setValue("role", val as OrganizationRole, {
                    shouldValidate: true,
                  })
                }
              >
                <SelectTrigger id="invite-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="member">Member</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="viewer">Viewer</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="sm:col-span-3">
              <Button
                type="submit"
                className="w-full"
                loading={createMutation.isPending}
              >
                <Send className="h-3.5 w-3.5" />
                Send invite
              </Button>
            </div>
          </form>

          {isDev && devLastInvitation?.token && (
            <div className="rounded-xl border border-[#CBE5FF] bg-[#EAF5FF] p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#113264]">
                  Development helper — Delivery status:{" "}
                  <span className="uppercase">
                    {devLastInvitation.delivery_status}
                  </span>
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    const url = `${window.location.origin}/invite/accept?token=${encodeURIComponent(devLastInvitation.token!)}`;
                    void navigator.clipboard.writeText(url);
                    toast.success("Development accept URL copied.");
                  }}
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy invite link
                </Button>
              </div>
              <p className="text-[11px] text-[#20334D]">
                Shown only in local development because email delivery is{" "}
                <code>{devLastInvitation.delivery_status}</code>.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Organization invitations ({invitations.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {invitationsQuery.isPending ? (
            <CardListSkeleton rows={3} />
          ) : invitationsQuery.isError ? (
            <ErrorState
              message={getErrorMessage(invitationsQuery.error)}
              status={
                isApiError(invitationsQuery.error)
                  ? invitationsQuery.error.status
                  : undefined
              }
              onRetry={() => void invitationsQuery.refetch()}
            />
          ) : invitations.length === 0 ? (
            <EmptyState
              icon={Mail}
              title="No invitations yet"
              description="Send an invitation above to add colleagues to this organization."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E4EAF2] text-[11px] font-semibold uppercase tracking-wider text-[#718096]">
                    <th className="py-3 pr-4">Email</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Invited</th>
                    <th className="py-3 px-4">Expires</th>
                    <th className="py-3 pl-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4EAF2]">
                  {invitations.map((inv) => {
                    const state = getInvitationState(inv);
                    return (
                      <tr key={inv.id} className="hover:bg-[#F5F8FC]/60">
                        <td className="py-3.5 pr-4 text-sm font-medium text-[#113264]">
                          {inv.email}
                        </td>
                        <td className="py-3.5 px-4">
                          <RoleBadge role={inv.role} />
                        </td>
                        <td className="py-3.5 px-4">
                          <Badge tone={state.tone}>{state.label}</Badge>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#718096]">
                          {formatShortDate(inv.created_at)}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#718096]">
                          {formatShortDate(inv.expires_at)}
                        </td>
                        <td className="py-3.5 pl-4 text-right">
                          {state.isActive ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setRevokingInvitation(inv)}
                              className="text-[#D9485F] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Revoke
                            </Button>
                          ) : (
                            <span className="text-xs text-[#718096]">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(revokingInvitation)}
        onOpenChange={(open) => {
          if (!open) setRevokingInvitation(null);
        }}
        title="Revoke invitation"
        description={`Revoke the pending invitation for ${revokingInvitation?.email ?? "this email"}? The invitation link will stop working immediately.`}
        confirmLabel="Revoke invitation"
        loading={revokeMutation.isPending}
        onConfirm={() => {
          if (revokingInvitation) {
            revokeMutation.mutate(revokingInvitation.id);
          }
        }}
      />
    </div>
  );
}
