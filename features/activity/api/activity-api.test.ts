import { describe, expect, it } from "vitest";
import { formatActivityItem } from "@/features/activity/api/activity-api";
import type { ActivityResponseDTO } from "@/types/api";

function makeActivity(
  overrides: Partial<ActivityResponseDTO>
): ActivityResponseDTO {
  return {
    id: "act-1",
    organization_id: "org-1",
    actor_id: "user-1",
    actor_name: "Sarah Johnson",
    entity_type: "task",
    entity_id: "task-1",
    action: "task.completed",
    metadata: { project_id: "proj-1" },
    created_at: "2026-12-20T10:00:00Z",
    ...overrides,
  };
}

describe("formatActivityItem", () => {
  it("formats known task status and completion actions", () => {
    const completed = formatActivityItem(makeActivity({ action: "task.completed" }));
    expect(completed.actor).toBe("Sarah Johnson");
    expect(completed.summary).toBe("completed a task");
    expect(completed.href).toBe("/app/projects/proj-1/tasks/task-1");

    const status = formatActivityItem(
      makeActivity({
        action: "task.status_changed",
        metadata: { project_id: "proj-1", status: "in_progress" },
      })
    );
    expect(status.summary).toBe("updated task status to in progress");
  });

  it("provides a clean fallback for unfamiliar actions without raw JSON", () => {
    const unknown = formatActivityItem(
      makeActivity({
        actor_name: "",
        entity_type: "webhook",
        action: "webhook.dispatched",
      })
    );
    expect(unknown.actor).toBe("System");
    expect(unknown.summary).toBe("webhook dispatched (webhook)");
    expect(unknown.href).toBeNull();
  });
});
