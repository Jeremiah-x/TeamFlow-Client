import type { OrganizationRole } from "@/types/api";

export type OrgAction = "create" | "read" | "update" | "delete";

/**
 * Mirrors teamflow-api/internal/service/organization_service.go `permissionsMap`.
 * Backend remains authoritative for every request.
 */
const ROLE_ACTIONS: Record<OrganizationRole, readonly OrgAction[]> = {
  admin: ["create", "read", "update", "delete"],
  member: ["create", "read", "update"],
  viewer: ["read"],
};

export function hasOrgAction(
  role: OrganizationRole | null | undefined,
  action: OrgAction
): boolean {
  if (!role) return false;
  return ROLE_ACTIONS[role]?.includes(action) ?? false;
}

export interface OrgPermissions {
  role: OrganizationRole | null;
  canRead: boolean;
  canCreateProject: boolean;
  canUpdateProject: boolean;
  canDeleteProject: boolean;
  canCreateTask: boolean;
  canUpdateTask: boolean;
  canDeleteTask: boolean;
  canCreateComment: boolean;
  canManageMembers: boolean;
  canManageInvitations: boolean;
  canUpdateOrganization: boolean;
  canDeleteOrganization: boolean;
}

/**
 * Centralized permission helper derived from the user's current role in the active organization.
 * Note:
 * - router.go guards `PUT /organizations/{id}`, `PUT /members/{id}/role`, `POST/GET/DELETE /invitations`
 *   with admin-only checks in services or `delete` / `update` middleware.
 * - Specifically, `UpdateOrganization` uses `update` middleware in router.go, while `DeleteOrganization`
 *   and `RemoveMember` use `delete` (admin only). `UpdateMemberRole`, `InviteMember`, `ListInvitations`,
 *   and `RevokeInvitation` explicitly check `role === "admin"` in the Go service layer.
 */
export function getOrgPermissions(
  role: OrganizationRole | null | undefined
): OrgPermissions {
  const normalized = role ?? null;
  const isAdmin = normalized === "admin";
  const canCreate = hasOrgAction(normalized, "create");
  const canRead = hasOrgAction(normalized, "read");
  const canUpdate = hasOrgAction(normalized, "update");
  const canDelete = hasOrgAction(normalized, "delete");

  return {
    role: normalized,
    canRead,
    canCreateProject: canCreate,
    canUpdateProject: canUpdate,
    canDeleteProject: canDelete,
    canCreateTask: canCreate,
    canUpdateTask: canUpdate,
    canDeleteTask: canDelete,
    canCreateComment: canCreate,
    canManageMembers: isAdmin,
    canManageInvitations: isAdmin,
    canUpdateOrganization: isAdmin || canUpdate,
    canDeleteOrganization: isAdmin && canDelete,
  };
}

/**
 * Mirrors CommentService.authorizeAuthorOrAdmin + router.go DELETE/PUT comment middleware ("update").
 * Viewers only have "read" so they cannot modify/delete comments even if previously authored.
 */
export function canModifyComment(
  role: OrganizationRole | null | undefined,
  currentUserId: string | null | undefined,
  commentUserId: string
): boolean {
  if (!role || !currentUserId) return false;
  if (!hasOrgAction(role, "update")) return false;
  return role === "admin" || currentUserId === commentUserId;
}

export function formatRoleLabel(role: OrganizationRole | null | undefined): string {
  switch (role) {
    case "admin":
      return "Admin";
    case "member":
      return "Member";
    case "viewer":
      return "Viewer";
    default:
      return "Member";
  }
}
