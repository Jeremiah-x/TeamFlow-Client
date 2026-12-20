import { describe, expect, it } from "vitest";
import { registerSchema } from "@/features/auth/schemas/auth-schemas";
import { createOrganizationSchema } from "@/features/organizations/schemas/organization-schemas";
import { taskFormSchema } from "@/features/tasks/schemas/task-schemas";

describe("validation schemas", () => {
  it("rejects mismatched confirmation passwords in registerSchema", () => {
    const res = registerSchema.safeParse({
      full_name: "John Doe",
      email: "john@example.com",
      password: "password123",
      confirm_password: "password456",
    });
    expect(res.success).toBe(false);
  });

  it("validates organization slug pattern", () => {
    expect(
      createOrganizationSchema.safeParse({
        name: "Acme Studio",
        slug: "acme-studio",
      }).success
    ).toBe(true);
    expect(
      createOrganizationSchema.safeParse({
        name: "Acme Studio",
        slug: "-Acme-",
      }).success
    ).toBe(false);
  });

  it("enforces task title max length", () => {
    expect(
      taskFormSchema.safeParse({
        title: "Valid task",
        status: "todo",
        priority: "medium",
      }).success
    ).toBe(true);

    expect(
      taskFormSchema.safeParse({
        title: "x".repeat(256),
        status: "todo",
        priority: "medium",
      }).success
    ).toBe(false);
  });
});
