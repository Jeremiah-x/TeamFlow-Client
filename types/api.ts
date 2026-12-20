export type OrganizationRole = "admin" | "member" | "viewer";

export type TaskStatus =
  | "todo"
  | "in_progress"
  | "in_review"
  | "completed"
  | "cancelled";

export type TaskPriority = "low" | "medium" | "high" | "urgent";

export interface ErrorResponseDTO {
  error: string;
}

export interface PaginationDTO {
  limit: number;
  offset: number;
  total: number;
}

export interface RegisterRequestDTO {
  email: string;
  password: string;
  full_name: string;
}

export interface RegisterResponseDTO {
  id: string;
  email: string;
  full_name: string;
  created_at: string;
}

export interface LoginRequestDTO {
  email: string;
  password: string;
}

export interface AuthTokenResponseDTO {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

export interface ProfileResponseDTO {
  id: string;
  user_id: string;
  email: string;
  full_name: string;
  created_at: string;
  updated_at: string;
}

export interface UpdateProfileRequestDTO {
  full_name: string;
}

export interface ChangePasswordRequestDTO {
  current_password: string;
  new_password: string;
}

export interface OrganizationResponseDTO {
  id: string;
  name: string;
  slug: string;
  created_at: string;
  updated_at: string;
}

export interface CreateOrganizationRequestDTO {
  name: string;
  slug: string;
}

export interface UpdateOrganizationRequestDTO {
  name: string;
  slug?: string;
}

export interface OrganizationMemberResponseDTO {
  organization_id: string;
  user_id: string;
  email: string;
  full_name: string;
  role: OrganizationRole;
  joined_at: string;
}

export interface UpdateMemberRoleRequestDTO {
  role: OrganizationRole;
}

export interface InviteMemberRequestDTO {
  email: string;
  role?: OrganizationRole;
}

export interface InvitationResponseDTO {
  id: string;
  organization_id: string;
  email: string;
  role: OrganizationRole;
  invited_by: string | null;
  expires_at: string;
  accepted_at: string | null;
  revoked_at: string | null;
  created_at: string;
}

export interface CreateInvitationResponseDTO extends InvitationResponseDTO {
  delivery_status: string;
  token?: string;
}

export interface AcceptInvitationRequestDTO {
  token: string;
}

export interface CreateProjectRequestDTO {
  name: string;
  description?: string;
}

export interface UpdateProjectRequestDTO {
  name: string;
  description: string;
}

export interface ProjectResponseDTO {
  id: string;
  organization_id: string;
  name: string;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface CreateTaskRequestDTO {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignee_id?: string | null;
  due_date?: string | null;
}

/**
 * General task update payload sent via PUT (aligned with router.go).
 * Omitted properties remain unchanged; explicit null clears nullable fields
 * (description, assignee_id, due_date).
 */
export interface UpdateTaskRequestDTO {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignee_id?: string | null;
  due_date?: string | null;
}

export interface TaskResponseDTO {
  id: string;
  organization_id: string;
  project_id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignee_id: string | null;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface ListTasksResponseDTO {
  data: TaskResponseDTO[];
  pagination: PaginationDTO;
}

export interface TaskListFiltersDTO {
  status?: TaskStatus | "";
  priority?: TaskPriority | "";
  assignee_id?: string;
  search?: string;
  limit?: number;
  offset?: number;
}

export interface CommentRequestDTO {
  content: string;
}

export interface CommentResponseDTO {
  id: string;
  organization_id: string;
  task_id: string;
  user_id: string;
  author_name: string;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface ListCommentsResponseDTO {
  data: CommentResponseDTO[];
  pagination: PaginationDTO;
}

export interface ActivityResponseDTO {
  id: string;
  organization_id: string;
  actor_id: string | null;
  actor_name: string;
  entity_type: string;
  entity_id: string;
  action: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface ListActivitiesResponseDTO {
  data: ActivityResponseDTO[];
  pagination: PaginationDTO;
}

export interface ActivityFiltersDTO {
  entity_type?: string;
  actor_id?: string;
  action?: string;
  limit?: number;
  offset?: number;
}
