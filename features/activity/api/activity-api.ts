import { apiRequest } from "@/lib/api/client";
import type {
  ActivityFiltersDTO,
  ActivityResponseDTO,
  ListActivitiesResponseDTO,
} from "@/types/api";

export const activityApi = {
  listOrganization(
    organizationId: string,
    filters: ActivityFiltersDTO = {},
    signal?: AbortSignal
  ): Promise<ListActivitiesResponseDTO> {
    const params = new URLSearchParams();
    if (filters.entity_type) params.set("entity_type", filters.entity_type);
    if (filters.actor_id) params.set("actor_id", filters.actor_id);
    if (filters.action) params.set("action", filters.action);
    if (typeof filters.limit === "number") {
      params.set("limit", String(filters.limit));
    }
    if (typeof filters.offset === "number") {
      params.set("offset", String(filters.offset));
    }

    const qs = params.toString();
    const suffix = qs ? `?${qs}` : "";

    return apiRequest<ListActivitiesResponseDTO>(
      `/organizations/${organizationId}/activities${suffix}`,
      {
        method: "GET",
        signal,
      }
    );
  },

  listProject(
    organizationId: string,
    projectId: string,
    limit = 20,
    offset = 0,
    signal?: AbortSignal
  ): Promise<ListActivitiesResponseDTO> {
    const params = new URLSearchParams({
      limit: String(limit),
      offset: String(offset),
    });
    return apiRequest<ListActivitiesResponseDTO>(
      `/organizations/${organizationId}/projects/${projectId}/activities?${params.toString()}`,
      {
        method: "GET",
        signal,
      }
    );
  },

  listTask(
    organizationId: string,
    projectId: string,
    taskId: string,
    limit = 20,
    offset = 0,
    signal?: AbortSignal
  ): Promise<ListActivitiesResponseDTO> {
    const params = new URLSearchParams({
      limit: String(limit),
      offset: String(offset),
    });
    return apiRequest<ListActivitiesResponseDTO>(
      `/organizations/${organizationId}/projects/${projectId}/tasks/${taskId}/activities?${params.toString()}`,
      {
        method: "GET",
        signal,
      }
    );
  },
};

export interface FormattedActivity {
  actor: string;
  summary: string;
  href: string | null;
}

function strMeta(
  metadata: Record<string, unknown> | undefined,
  key: string
): string | null {
  if (!metadata) return null;
  const val = metadata[key];
  return typeof val === "string" && val.trim() ? val.trim() : null;
}

function formatEnumLabel(raw: string): string {
  return raw.replace(/_/g, " ");
}

/**
 * Formats organization/project/task activity events cleanly without exposing
 * raw metadata JSON, with a resilient fallback for unfamiliar actions.
 */
export function formatActivityItem(
  item: ActivityResponseDTO
): FormattedActivity {
  const actor = item.actor_name?.trim() || "System";
  const meta = item.metadata ?? {};
  const title = strMeta(meta, "title");
  const name = strMeta(meta, "name");
  const projectId = strMeta(meta, "project_id");
  const taskId = strMeta(meta, "task_id");
  const status = strMeta(meta, "status");
  const priority = strMeta(meta, "priority");
  const role = strMeta(meta, "role");
  const email = strMeta(meta, "email");

  let summary = "";
  let href: string | null = null;

  switch (item.action) {
    case "organization.created":
      summary = `created organization${name ? ` "${name}"` : ""}`;
      href = "/app/settings/organization";
      break;
    case "organization.updated":
      summary = `updated organization settings${name ? ` (${name})` : ""}`;
      href = "/app/settings/organization";
      break;
    case "member.invited":
      summary = `invited ${email ?? "a member"}${role ? ` as ${role}` : ""}`;
      href = "/app/invitations";
      break;
    case "invitation.revoked":
      summary = "revoked an organization invitation";
      href = "/app/invitations";
      break;
    case "member.joined":
      summary = `joined the organization${role ? ` as ${role}` : ""}`;
      href = "/app/members";
      break;
    case "member.role_updated":
      summary = `updated a member's role${role ? ` to ${role}` : ""}`;
      href = "/app/members";
      break;
    case "member.removed":
      summary = "removed a member from the organization";
      href = "/app/members";
      break;
    case "member.left":
      summary = "left the organization";
      href = "/app/members";
      break;
    case "project.created":
      summary = `created project${name ? ` "${name}"` : ""}`;
      href = `/app/projects/${item.entity_id}`;
      break;
    case "project.updated":
      summary = `updated project${name ? ` "${name}"` : ""}`;
      href = `/app/projects/${item.entity_id}`;
      break;
    case "project.deleted":
      summary = "deleted a project";
      href = "/app/projects";
      break;
    case "task.created":
      summary = `created task${title ? ` "${title}"` : ""}`;
      if (projectId) href = `/app/projects/${projectId}/tasks/${item.entity_id}`;
      break;
    case "task.updated":
      summary = `updated task${title ? ` "${title}"` : ""}`;
      if (projectId) href = `/app/projects/${projectId}/tasks/${item.entity_id}`;
      break;
    case "task.status_changed":
      summary = `updated task status${status ? ` to ${formatEnumLabel(status)}` : ""}`;
      if (projectId) href = `/app/projects/${projectId}/tasks/${item.entity_id}`;
      break;
    case "task.completed":
      summary = "completed a task";
      if (projectId) href = `/app/projects/${projectId}/tasks/${item.entity_id}`;
      break;
    case "task.priority_changed":
      summary = `changed task priority${priority ? ` to ${priority}` : ""}`;
      if (projectId) href = `/app/projects/${projectId}/tasks/${item.entity_id}`;
      break;
    case "task.assigned": {
      const hasAssignee = typeof meta.assignee_id === "string" && meta.assignee_id.length > 0;
      summary = hasAssignee ? "assigned a task" : "unassigned a task";
      if (projectId) href = `/app/projects/${projectId}/tasks/${item.entity_id}`;
      break;
    }
    case "task.deleted":
      summary = "deleted a task";
      if (projectId) href = `/app/projects/${projectId}`;
      break;
    case "comment.added":
      summary = "commented on a task";
      if (projectId && taskId) href = `/app/projects/${projectId}/tasks/${taskId}`;
      break;
    case "comment.updated":
      summary = "edited a task comment";
      if (projectId && taskId) href = `/app/projects/${projectId}/tasks/${taskId}`;
      break;
    case "comment.deleted":
      summary = "deleted a task comment";
      if (projectId && taskId) href = `/app/projects/${projectId}/tasks/${taskId}`;
      break;
    default: {
      const readableAction = item.action.replace(/[._]/g, " ");
      summary = `${readableAction} (${item.entity_type})`;
      break;
    }
  }

  return { actor, summary, href };
}
