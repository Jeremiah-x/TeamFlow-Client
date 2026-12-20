import { apiRequest } from "@/lib/api/client";
import type {
  CreateTaskRequestDTO,
  ListTasksResponseDTO,
  TaskListFiltersDTO,
  TaskPriority,
  TaskResponseDTO,
  TaskStatus,
  UpdateTaskRequestDTO,
} from "@/types/api";

export const tasksApi = {
  list(
    organizationId: string,
    projectId: string,
    filters: TaskListFiltersDTO = {},
    signal?: AbortSignal
  ): Promise<ListTasksResponseDTO> {
    const params = new URLSearchParams();
    if (filters.status) params.set("status", filters.status);
    if (filters.priority) params.set("priority", filters.priority);
    if (filters.assignee_id) params.set("assignee_id", filters.assignee_id);
    if (filters.search?.trim()) params.set("search", filters.search.trim());
    if (typeof filters.limit === "number") {
      params.set("limit", String(filters.limit));
    }
    if (typeof filters.offset === "number") {
      params.set("offset", String(filters.offset));
    }

    const qs = params.toString();
    const suffix = qs ? `?${qs}` : "";

    return apiRequest<ListTasksResponseDTO>(
      `/organizations/${organizationId}/projects/${projectId}/tasks${suffix}`,
      {
        method: "GET",
        signal,
      }
    );
  },

  getById(
    organizationId: string,
    projectId: string,
    taskId: string,
    signal?: AbortSignal
  ): Promise<TaskResponseDTO> {
    return apiRequest<TaskResponseDTO>(
      `/organizations/${organizationId}/projects/${projectId}/tasks/${taskId}`,
      {
        method: "GET",
        signal,
      }
    );
  },

  create(
    organizationId: string,
    projectId: string,
    payload: CreateTaskRequestDTO
  ): Promise<TaskResponseDTO> {
    return apiRequest<TaskResponseDTO>(
      `/organizations/${organizationId}/projects/${projectId}/tasks`,
      {
        method: "POST",
        body: payload,
      }
    );
  },

  update(
    organizationId: string,
    projectId: string,
    taskId: string,
    payload: UpdateTaskRequestDTO
  ): Promise<TaskResponseDTO> {
    // router.go registers PUT for general partial-update semantics.
    return apiRequest<TaskResponseDTO>(
      `/organizations/${organizationId}/projects/${projectId}/tasks/${taskId}`,
      {
        method: "PUT",
        body: payload,
      }
    );
  },

  updateStatus(
    organizationId: string,
    projectId: string,
    taskId: string,
    status: TaskStatus
  ): Promise<TaskResponseDTO> {
    return apiRequest<TaskResponseDTO>(
      `/organizations/${organizationId}/projects/${projectId}/tasks/${taskId}/status`,
      {
        method: "PATCH",
        body: { status },
      }
    );
  },

  updatePriority(
    organizationId: string,
    projectId: string,
    taskId: string,
    priority: TaskPriority
  ): Promise<TaskResponseDTO> {
    return apiRequest<TaskResponseDTO>(
      `/organizations/${organizationId}/projects/${projectId}/tasks/${taskId}/priority`,
      {
        method: "PATCH",
        body: { priority },
      }
    );
  },

  updateAssignee(
    organizationId: string,
    projectId: string,
    taskId: string,
    assignee_id: string | null
  ): Promise<TaskResponseDTO> {
    return apiRequest<TaskResponseDTO>(
      `/organizations/${organizationId}/projects/${projectId}/tasks/${taskId}/assignee`,
      {
        method: "PATCH",
        body: { assignee_id },
      }
    );
  },

  remove(
    organizationId: string,
    projectId: string,
    taskId: string
  ): Promise<void> {
    return apiRequest<void>(
      `/organizations/${organizationId}/projects/${projectId}/tasks/${taskId}`,
      {
        method: "DELETE",
      }
    );
  },
};

/**
 * Computes a minimal partial-update payload by comparing form values against
 * the current task snapshot. Omitted fields remain unchanged on the backend,
 * while cleared nullable fields (description, assignee_id, due_date) are
 * explicitly sent as `null`.
 */
export function buildTaskUpdatePayload(
  original: TaskResponseDTO,
  values: {
    title: string;
    description?: string;
    status: TaskStatus;
    priority: TaskPriority;
    assignee_id?: string | null;
    due_date?: string | null;
  }
): UpdateTaskRequestDTO {
  const payload: UpdateTaskRequestDTO = {};

  const trimmedTitle = values.title.trim();
  if (trimmedTitle !== original.title) {
    payload.title = trimmedTitle;
  }

  const nextDescription = values.description?.trim() ?? "";
  if (nextDescription !== (original.description ?? "")) {
    payload.description = nextDescription === "" ? null : nextDescription;
  }

  if (values.status !== original.status) {
    payload.status = values.status;
  }

  if (values.priority !== original.priority) {
    payload.priority = values.priority;
  }

  const nextAssignee = values.assignee_id || null;
  if (nextAssignee !== (original.assignee_id ?? null)) {
    payload.assignee_id = nextAssignee;
  }

  const origDateInput = original.due_date
    ? original.due_date.slice(0, 10)
    : null;
  const nextDateInput = values.due_date?.trim()
    ? values.due_date.trim().slice(0, 10)
    : null;

  if (nextDateInput !== origDateInput) {
    payload.due_date = nextDateInput
      ? new Date(`${nextDateInput}T12:00:00.000Z`).toISOString()
      : null;
  }

  return payload;
}
