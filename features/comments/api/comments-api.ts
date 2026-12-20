import { apiRequest } from "@/lib/api/client";
import type {
  CommentResponseDTO,
  ListCommentsResponseDTO,
} from "@/types/api";

export const commentsApi = {
  list(
    organizationId: string,
    projectId: string,
    taskId: string,
    limit = 20,
    offset = 0,
    signal?: AbortSignal
  ): Promise<ListCommentsResponseDTO> {
    const params = new URLSearchParams({
      limit: String(limit),
      offset: String(offset),
    });
    return apiRequest<ListCommentsResponseDTO>(
      `/organizations/${organizationId}/projects/${projectId}/tasks/${taskId}/comments?${params.toString()}`,
      {
        method: "GET",
        signal,
      }
    );
  },

  create(
    organizationId: string,
    projectId: string,
    taskId: string,
    content: string
  ): Promise<CommentResponseDTO> {
    return apiRequest<CommentResponseDTO>(
      `/organizations/${organizationId}/projects/${projectId}/tasks/${taskId}/comments`,
      {
        method: "POST",
        body: { content },
      }
    );
  },

  update(
    organizationId: string,
    projectId: string,
    taskId: string,
    commentId: string,
    content: string
  ): Promise<CommentResponseDTO> {
    return apiRequest<CommentResponseDTO>(
      `/organizations/${organizationId}/projects/${projectId}/tasks/${taskId}/comments/${commentId}`,
      {
        method: "PUT",
        body: { content },
      }
    );
  },

  remove(
    organizationId: string,
    projectId: string,
    taskId: string,
    commentId: string
  ): Promise<void> {
    return apiRequest<void>(
      `/organizations/${organizationId}/projects/${projectId}/tasks/${taskId}/comments/${commentId}`,
      {
        method: "DELETE",
      }
    );
  },
};
