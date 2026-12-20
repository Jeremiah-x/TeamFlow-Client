import type { ActivityFiltersDTO, TaskListFiltersDTO } from "@/types/api";

export const queryKeys = {
  profile: ["profile"] as const,
  organizations: ["organizations"] as const,
  organization: (organizationId: string) =>
    ["organization", organizationId] as const,
  members: (organizationId: string) =>
    ["organization", organizationId, "members"] as const,
  member: (organizationId: string, userId: string) =>
    ["organization", organizationId, "members", userId] as const,
  invitations: (organizationId: string) =>
    ["organization", organizationId, "invitations"] as const,
  projects: (organizationId: string) =>
    ["organization", organizationId, "projects"] as const,
  project: (organizationId: string, projectId: string) =>
    ["organization", organizationId, "projects", projectId] as const,
  tasks: (
    organizationId: string,
    projectId: string,
    filters: TaskListFiltersDTO
  ) =>
    [
      "organization",
      organizationId,
      "projects",
      projectId,
      "tasks",
      filters,
    ] as const,
  task: (organizationId: string, projectId: string, taskId: string) =>
    ["organization", organizationId, "projects", projectId, "tasks", taskId] as const,
  comments: (organizationId: string, projectId: string, taskId: string) =>
    [
      "organization",
      organizationId,
      "projects",
      projectId,
      "tasks",
      taskId,
      "comments",
    ] as const,
  activities: (organizationId: string, scope: ActivityFiltersDTO & { projectId?: string; taskId?: string }) =>
    ["organization", organizationId, "activities", scope] as const,
  dashboard: (organizationId: string, mode: string) =>
    ["organization", organizationId, "dashboard", mode] as const,
};
