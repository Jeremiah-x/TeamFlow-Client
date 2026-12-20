import { describe, expect, it } from "vitest";
import { buildTaskUpdatePayload } from "@/features/tasks/api/tasks-api";
import type { TaskResponseDTO } from "@/types/api";

const BASE_TASK: TaskResponseDTO = {
  id: "task-1",
  organization_id: "org-1",
  project_id: "proj-1",
  title: "Implement auth middleware",
  description: "Verify JWT claims",
  status: "in_progress",
  priority: "high",
  assignee_id: "user-1",
  due_date: "2026-12-25T12:00:00Z",
  created_at: "2026-12-19T10:00:00Z",
  updated_at: "2026-12-19T10:00:00Z",
};

describe("buildTaskUpdatePayload", () => {
  it("omits unchanged fields", () => {
    const payload = buildTaskUpdatePayload(BASE_TASK, {
      title: "Implement auth middleware",
      description: "Verify JWT claims",
      status: "in_progress",
      priority: "high",
      assignee_id: "user-1",
      due_date: "2026-12-25",
    });
    expect(payload).toEqual({});
  });

  it("explicitly sends null when clearing nullable fields without resetting others", () => {
    const payload = buildTaskUpdatePayload(BASE_TASK, {
      title: "Implement auth middleware",
      description: "",
      status: "in_progress",
      priority: "high",
      assignee_id: null,
      due_date: "",
    });
    expect(payload).toEqual({
      description: null,
      assignee_id: null,
      due_date: null,
    });
    expect(payload.title).toBeUndefined();
    expect(payload.status).toBeUndefined();
    expect(payload.priority).toBeUndefined();
  });
});
