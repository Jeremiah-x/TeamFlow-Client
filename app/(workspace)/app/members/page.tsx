"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  LogOut,
  Mail,
  Search,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { CardListSkeleton } from "@/components/feedback/loading-skeleton";
import { Avatar } from "@/components/ui/avatar";
import { RoleBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ACTIVE_ORG_STORAGE_KEY, useAuth } from "@/features/auth/hooks/use-auth";
import { membersApi } from "@/features/members/api/members-api";
import { useOrganizationContext } from "@/features/organizations/hooks/use-organization-context";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { queryKeys } from "@/lib/query/query-keys";
import { formatShortDate } from "@/lib/utils/format";
import type {
  OrganizationMemberResponseDTO,
  OrganizationRole,
} from "@/types/api";

export default function MembersPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const {
    activeOrganizationId,
    activeOrganization,
    permissions,
    refetchOrganizations,
  } = useOrganizationContext();

  const [search, setSearch] = React.useState("");
  const [selectedUserId, setSelectedUserId] = React.useState<string | null>(
    null
  );
  const [memberToRemove, setMemberToRemove] =
    React.useState<OrganizationMemberResponseDTO | null>(null);
  const [leaveOpen, setLeaveOpen] = React.useState(false);

  const membersQuery = useQuery({
    queryKey: queryKeys.members(activeOrganizationId ?? "none"),
    queryFn: ({ signal }) => membersApi.list(activeOrganizationId!, signal),
    enabled: Boolean(activeOrganizationId),
  });

  const memberDetailQuery = useQuery({
    queryKey: queryKeys.member(
      activeOrganizationId ?? "none",
      selectedUserId ?? "none"
    ),
    queryFn: ({ signal }) =>
      membersApi.getById(activeOrganizationId!, selectedUserId!, signal),
    enabled: Boolean(activeOrganizationId && selectedUserId),
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({
      userId,
      role,
    }: {
      userId: string;
      role: OrganizationRole;
    }) => membersApi.updateRole(activeOrganizationId!, userId, { role }),
    onSuccess: async (updated) => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.members(activeOrganizationId!),
      });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.member(activeOrganizationId!, updated.user_id),
      });
      await queryClient.invalidateQueries({
        queryKey: ["organization", activeOrganizationId!, "activities"],
      });
      toast.success(`Updated ${updated.full_name}'s role to ${updated.role}.`);
    },
    onError: (err) => {
      if (isApiError(err) && err.status === 409) {
        toast.error(
          "Cannot demote the last organization administrator. Assign another admin first."
        );
        return;
      }
      if (isApiError(err) && err.status === 403) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.members(activeOrganizationId!),
        });
      }
      toast.error(getErrorMessage(err, "Failed to update member role."));
    },
  });

  const removeMemberMutation = useMutation({
    mutationFn: (targetUserId: string) =>
      membersApi.removeMember(activeOrganizationId!, targetUserId),
    onSuccess: async () => {
      setMemberToRemove(null);
      setSelectedUserId(null);
      await queryClient.invalidateQueries({
        queryKey: queryKeys.members(activeOrganizationId!),
      });
      await queryClient.invalidateQueries({
        queryKey: ["organization", activeOrganizationId!, "activities"],
      });
      toast.success("Member removed from organization.");
    },
    onError: (err) => {
      if (isApiError(err) && err.status === 409) {
        toast.error(
          "Cannot remove the last organization administrator. Promote another member to admin first."
        );
        return;
      }
      toast.error(getErrorMessage(err, "Failed to remove member."));
    },
  });

  const leaveMutation = useMutation({
    mutationFn: () => membersApi.leaveOrganization(activeOrganizationId!),
    onSuccess: async () => {
      setLeaveOpen(false);
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(ACTIVE_ORG_STORAGE_KEY);
      }
      queryClient.removeQueries({
        queryKey: ["organization", activeOrganizationId!],
      });
      await queryClient.invalidateQueries({ queryKey: queryKeys.organizations });
      await refetchOrganizations();
      toast.success(`You left ${activeOrganization?.name ?? "the organization"}.`);
    },
    onError: (err) => {
      if (isApiError(err) && err.status === 409) {
        toast.error(
          "You are the last administrator of this organization. Promote another member to admin or delete the organization in settings."
        );
        return;
      }
      toast.error(getErrorMessage(err, "Unable to leave organization."));
    },
  });

  const members = React.useMemo(
    () => membersQuery.data ?? [],
    [membersQuery.data]
  );
  const filteredMembers = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.full_name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q)
    );
  }, [members, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#113264]">
            Members
          </h1>
          <p className="mt-1 text-sm text-[#718096]">
            Manage team access and roles in{" "}
            <span className="font-medium text-[#20334D]">
              {activeOrganization?.name}
            </span>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setLeaveOpen(true)}
          >
            <LogOut className="h-3.5 w-3.5" />
            Leave organization
          </Button>
          {permissions.canManageInvitations && (
            <Link
              href="/app/invitations"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#0091FF] px-3 text-xs font-medium text-white shadow-xs hover:bg-[#007EE0]"
            >
              <Mail className="h-3.5 w-3.5" />
              Invite member
            </Link>
          )}
        </div>
      </div>

      <Card>
        <CardHeader className="flex-col sm:flex-row sm:items-center">
          <div className="flex-1">
            <CardTitle>Member directory ({members.length})</CardTitle>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#718096]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter loaded members..."
              aria-label="Filter loaded members"
              className="pl-9"
            />
          </div>
        </CardHeader>

        <CardContent>
          {membersQuery.isPending ? (
            <CardListSkeleton rows={4} />
          ) : membersQuery.isError ? (
            <ErrorState
              message={getErrorMessage(membersQuery.error)}
              status={
                isApiError(membersQuery.error)
                  ? membersQuery.error.status
                  : undefined
              }
              onRetry={() => void membersQuery.refetch()}
            />
          ) : filteredMembers.length === 0 ? (
            <EmptyState
              icon={Users}
              title={search ? "No matching members" : "No members found"}
              description={
                search
                  ? "Try clearing your search filter."
                  : "Invite teammates to collaborate in this workspace."
              }
            />
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E4EAF2] text-[11px] font-semibold uppercase tracking-wider text-[#718096]">
                      <th className="py-3 pr-4">Member</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4">Joined</th>
                      <th className="py-3 pl-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4EAF2]">
                    {filteredMembers.map((member) => {
                      const isSelf = member.user_id === user?.user_id;
                      return (
                        <tr
                          key={member.user_id}
                          className="hover:bg-[#F5F8FC]/70 transition-colors"
                        >
                          <td className="py-3.5 pr-4">
                            <button
                              type="button"
                              onClick={() => setSelectedUserId(member.user_id)}
                              className="flex items-center gap-3 text-left cursor-pointer group"
                            >
                              <Avatar name={member.full_name} size="md" />
                              <div>
                                <p className="text-sm font-medium text-[#113264] group-hover:text-[#0091FF]">
                                  {member.full_name}{" "}
                                  {isSelf && (
                                    <span className="text-xs font-normal text-[#718096]">
                                      (You)
                                    </span>
                                  )}
                                </p>
                                <p className="text-xs text-[#718096]">
                                  {member.email}
                                </p>
                              </div>
                            </button>
                          </td>

                          <td className="py-3.5 px-4">
                            {permissions.canManageMembers ? (
                              <div className="w-32">
                                <Select
                                  value={member.role}
                                  onValueChange={(val) =>
                                    updateRoleMutation.mutate({
                                      userId: member.user_id,
                                      role: val as OrganizationRole,
                                    })
                                  }
                                  disabled={updateRoleMutation.isPending}
                                >
                                  <SelectTrigger
                                    aria-label={`Role for ${member.full_name}`}
                                  >
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="admin">Admin</SelectItem>
                                    <SelectItem value="member">Member</SelectItem>
                                    <SelectItem value="viewer">Viewer</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                            ) : (
                              <RoleBadge role={member.role} />
                            )}
                          </td>

                          <td className="py-3.5 px-4 text-xs text-[#718096]">
                            {formatShortDate(member.joined_at)}
                          </td>

                          <td className="py-3.5 pl-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setSelectedUserId(member.user_id)}
                              >
                                Details
                              </Button>
                              {permissions.canManageMembers && !isSelf && (
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  aria-label={`Remove ${member.full_name}`}
                                  onClick={() => setMemberToRemove(member)}
                                  className="text-[#D9485F] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile cards */}
              <div className="space-y-3 md:hidden">
                {filteredMembers.map((member) => {
                  const isSelf = member.user_id === user?.user_id;
                  return (
                    <div
                      key={member.user_id}
                      className="rounded-xl border border-[#E4EAF2] p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <Avatar name={member.full_name} size="md" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#113264]">
                              {member.full_name} {isSelf && "(You)"}
                            </p>
                            <p className="truncate text-xs text-[#718096]">
                              {member.email}
                            </p>
                          </div>
                        </div>
                        <RoleBadge role={member.role} />
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1 text-xs text-[#718096]">
                        <span>Joined {formatShortDate(member.joined_at)}</span>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => setSelectedUserId(member.user_id)}
                          >
                            View
                          </Button>
                          {permissions.canManageMembers && !isSelf && (
                            <Button
                              size="sm"
                              variant="danger"
                              onClick={() => setMemberToRemove(member)}
                            >
                              Remove
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Member detail modal */}
      <Dialog
        open={Boolean(selectedUserId)}
        onOpenChange={(open) => {
          if (!open) setSelectedUserId(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Member details</DialogTitle>
            <DialogDescription>
              Membership information for {activeOrganization?.name}.
            </DialogDescription>
          </DialogHeader>
          {memberDetailQuery.isPending ? (
            <CardListSkeleton rows={1} />
          ) : memberDetailQuery.isError ? (
            <ErrorState
              message={getErrorMessage(memberDetailQuery.error)}
              onRetry={() => void memberDetailQuery.refetch()}
            />
          ) : memberDetailQuery.data ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <Avatar name={memberDetailQuery.data.full_name} size="lg" />
                <div>
                  <p className="text-base font-semibold text-[#113264]">
                    {memberDetailQuery.data.full_name}
                  </p>
                  <p className="text-xs text-[#718096]">
                    {memberDetailQuery.data.email}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E4EAF2] bg-[#F5F8FC] p-3.5 text-xs">
                <div>
                  <p className="text-[#718096]">Role</p>
                  <div className="mt-1">
                    <RoleBadge role={memberDetailQuery.data.role} />
                  </div>
                </div>
                <div>
                  <p className="text-[#718096]">Joined</p>
                  <p className="mt-1 font-medium text-[#113264]">
                    {formatShortDate(memberDetailQuery.data.joined_at)}
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-[#E4EAF2] p-3 text-xs text-[#718096] flex items-start gap-2">
                <UserCheck className="h-4 w-4 text-[#0091FF] shrink-0 mt-0.5" />
                <div>
                  {memberDetailQuery.data.role === "admin" &&
                    "Admins can create, read, update, and delete projects/tasks, manage members, and send or revoke invitations."}
                  {memberDetailQuery.data.role === "member" &&
                    "Members can create, read, and update projects, tasks, and comments, and delete their own comments."}
                  {memberDetailQuery.data.role === "viewer" &&
                    "Viewers have read-only access to projects, tasks, comments, and activity feeds."}
                </div>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Remove member confirmation */}
      <ConfirmDialog
        open={Boolean(memberToRemove)}
        onOpenChange={(open) => {
          if (!open) setMemberToRemove(null);
        }}
        title="Remove organization member"
        description={`Remove ${memberToRemove?.full_name ?? "this member"} from ${activeOrganization?.name ?? "the organization"}? They will lose access to all projects and tasks, and any tasks assigned to them will be unassigned.`}
        confirmLabel="Remove member"
        loading={removeMemberMutation.isPending}
        onConfirm={() => {
          if (memberToRemove) {
            removeMemberMutation.mutate(memberToRemove.user_id);
          }
        }}
      />

      {/* Leave organization confirmation */}
      <ConfirmDialog
        open={leaveOpen}
        onOpenChange={setLeaveOpen}
        title="Leave organization"
        description={`Are you sure you want to leave ${activeOrganization?.name ?? "this organization"}? If you are the last administrator, you must promote another admin or delete the organization instead.`}
        confirmLabel="Leave organization"
        loading={leaveMutation.isPending}
        onConfirm={() => leaveMutation.mutate()}
      />
    </div>
  );
}
