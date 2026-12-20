import { describe, expect, it } from "vitest";
import {
  canModifyComment,
  getOrgPermissions,
} from "@/lib/permissions/permissions";
import { queryKeys } from "@/lib/query/query-keys";

describe("permissions helper", () => {
  it("grants full permissions to admin", () => {
    const perms = getOrgPermissions("admin");
    expect(perms.canRead).toBe(true);
    expect(perms.canCreateProject).toBe(true);
    expect(perms.canUpdateProject).toBe(true);
    expect(perms.canDeleteProject).toBe(true);
    expect(perms.canManageMembers).toBe(true);
    expect(perms.canManageInvitations).toBe(true);
    expect(perms.canDeleteOrganization).toBe(true);
  });

  it("grants create/read/update but not delete or admin ops to member", () => {
    const perms = getOrgPermissions("member");
    expect(perms.canRead).toBe(true);
    expect(perms.canCreateProject).toBe(true);
    expect(perms.canUpdateTask).toBe(true);
    expect(perms.canDeleteProject).toBe(false);
    expect(perms.canDeleteTask).toBe(false);
    expect(perms.canManageMembers).toBe(false);
    expect(perms.canManageInvitations).toBe(false);
  });

  it("grants read-only permissions to viewer", () => {
    const perms = getOrgPermissions("viewer");
    expect(perms.canRead).toBe(true);
    expect(perms.canCreateProject).toBe(false);
    expect(perms.canUpdateTask).toBe(false);
    expect(perms.canCreateComment).toBe(false);
  });

  it("enforces comment edit/delete rules matching backend", () => {
    expect(canModifyComment("admin", "u1", "u2")).toBe(true);
    expect(canModifyComment("member", "u1", "u1")).toBe(true);
    expect(canModifyComment("member", "u1", "u2")).toBe(false);
    expect(canModifyComment("viewer", "u1", "u1")).toBe(false);
  });
});

describe("queryKeys organization scoping", () => {
  it("includes organizationId in all tenant-scoped keys", () => {
    expect(queryKeys.projects("org-a")).toEqual([
      "organization",
      "org-a",
      "projects",
    ]);
    expect(queryKeys.projects("org-b")).not.toEqual(
      queryKeys.projects("org-a")
    );
    expect(queryKeys.tasks("org-a", "proj-1", { status: "todo" })[1]).toBe(
      "org-a"
    );
  });
});
