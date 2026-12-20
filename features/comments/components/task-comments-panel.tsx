"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageSquare, Pencil, Send, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { CardListSkeleton } from "@/components/feedback/loading-skeleton";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { commentsApi } from "@/features/comments/api/comments-api";
import { useOrganizationContext } from "@/features/organizations/hooks/use-organization-context";
import {
  commentSchema,
  type CommentFormValues,
} from "@/features/tasks/schemas/task-schemas";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { canModifyComment } from "@/lib/permissions/permissions";
import { queryKeys } from "@/lib/query/query-keys";
import { formatRelativeTime } from "@/lib/utils/format";
import type { CommentResponseDTO } from "@/types/api";

interface TaskCommentsPanelProps {
  organizationId: string;
  projectId: string;
  taskId: string;
}

export function TaskCommentsPanel({
  organizationId,
  projectId,
  taskId,
}: TaskCommentsPanelProps) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { currentRole, permissions } = useOrganizationContext();

  const [limit, setLimit] = React.useState(20);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editingContent, setEditingContent] = React.useState("");
  const [deletingComment, setDeletingComment] =
    React.useState<CommentResponseDTO | null>(null);

  const form = useForm<CommentFormValues>({
    resolver: zodResolver(commentSchema),
    defaultValues: { content: "" },
  });

  const commentsQuery = useQuery({
    queryKey: [
      ...queryKeys.comments(organizationId, projectId, taskId),
      limit,
    ],
    queryFn: ({ signal }) =>
      commentsApi.list(organizationId, projectId, taskId, limit, 0, signal),
  });

  const invalidateRelated = async () => {
    await queryClient.invalidateQueries({
      queryKey: queryKeys.comments(organizationId, projectId, taskId),
    });
    await queryClient.invalidateQueries({
      queryKey: ["organization", organizationId, "activities"],
    });
  };

  const createMutation = useMutation({
    mutationFn: (content: string) =>
      commentsApi.create(organizationId, projectId, taskId, content),
    onSuccess: async () => {
      form.reset({ content: "" });
      await invalidateRelated();
      toast.success("Comment added.");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to post comment."));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ commentId, content }: { commentId: string; content: string }) =>
      commentsApi.update(organizationId, projectId, taskId, commentId, content),
    onSuccess: async () => {
      setEditingId(null);
      setEditingContent("");
      await invalidateRelated();
      toast.success("Comment updated.");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to update comment."));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (commentId: string) =>
      commentsApi.remove(organizationId, projectId, taskId, commentId),
    onSuccess: async () => {
      setDeletingComment(null);
      await invalidateRelated();
      toast.success("Comment deleted.");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to delete comment."));
    },
  });

  const comments = commentsQuery.data?.data ?? [];
  const total = commentsQuery.data?.pagination.total ?? 0;

  return (
    <div className="space-y-4">
      {permissions.canCreateComment && (
        <form
          onSubmit={form.handleSubmit((values) =>
            createMutation.mutate(values.content.trim())
          )}
          className="space-y-2"
        >
          <Textarea
            placeholder="Write a comment..."
            aria-label="Write a comment"
            className="min-h-[72px]"
            hasError={Boolean(form.formState.errors.content)}
            {...form.register("content")}
          />
          {form.formState.errors.content && (
            <p className="text-xs text-[#D9485F]">
              {form.formState.errors.content.message}
            </p>
          )}
          <div className="flex justify-end">
            <Button
              type="submit"
              size="sm"
              loading={createMutation.isPending}
            >
              <Send className="h-3.5 w-3.5" />
              Post comment
            </Button>
          </div>
        </form>
      )}

      {commentsQuery.isPending ? (
        <CardListSkeleton rows={2} />
      ) : commentsQuery.isError ? (
        <ErrorState
          message={getErrorMessage(commentsQuery.error, "Unable to load comments.")}
          status={
            isApiError(commentsQuery.error)
              ? commentsQuery.error.status
              : undefined
          }
          onRetry={() => void commentsQuery.refetch()}
        />
      ) : comments.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No comments yet"
          description="No comments yet. Start the conversation."
        />
      ) : (
        <div className="space-y-3">
          {comments.map((comment) => {
            const canEdit = canModifyComment(
              currentRole,
              user?.user_id,
              comment.user_id
            );
            const isEditing = editingId === comment.id;

            return (
              <div
                key={comment.id}
                className="rounded-xl border border-[#E4EAF2] bg-[#F5F8FC]/60 p-3.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar name={comment.author_name} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#113264]">
                        {comment.author_name}
                      </p>
                      <p className="text-[11px] text-[#718096]">
                        {formatRelativeTime(comment.created_at)}
                        {comment.updated_at !== comment.created_at && " (edited)"}
                      </p>
                    </div>
                  </div>

                  {canEdit && !isEditing && (
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Edit comment"
                        className="h-7 w-7"
                        onClick={() => {
                          setEditingId(comment.id);
                          setEditingContent(comment.content);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Delete comment"
                        className="h-7 w-7 text-[#D9485F] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                        onClick={() => setDeletingComment(comment)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}
                </div>

                {isEditing ? (
                  <div className="space-y-2">
                    <Textarea
                      value={editingContent}
                      onChange={(e) => setEditingContent(e.target.value)}
                      aria-label="Edit comment content"
                      className="min-h-[68px]"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setEditingId(null);
                          setEditingContent("");
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        loading={updateMutation.isPending}
                        disabled={!editingContent.trim()}
                        onClick={() =>
                          updateMutation.mutate({
                            commentId: comment.id,
                            content: editingContent.trim(),
                          })
                        }
                      >
                        Save
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="whitespace-pre-wrap break-words text-sm text-[#20334D] leading-relaxed">
                    {comment.content}
                  </p>
                )}
              </div>
            );
          })}

          {comments.length < total && (
            <div className="text-center">
              <Button
                variant="secondary"
                size="sm"
                loading={commentsQuery.isFetching}
                onClick={() => setLimit((prev) => Math.min(prev + 20, 100))}
              >
                Load more comments ({total - comments.length} remaining)
              </Button>
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deletingComment)}
        onOpenChange={(open) => {
          if (!open) setDeletingComment(null);
        }}
        title="Delete comment"
        description="Are you sure you want to delete this comment? This action cannot be undone."
        confirmLabel="Delete comment"
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deletingComment) {
            deleteMutation.mutate(deletingComment.id);
          }
        }}
      />
    </div>
  );
}
