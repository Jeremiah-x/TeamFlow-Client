import { render, screen } from "@testing-library/react";
import { Folder } from "lucide-react";
import { describe, expect, it, vi } from "vitest";
import { DemoDataBadge } from "@/components/feedback/demo-data-badge";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { PriorityBadge, StatusBadge } from "@/components/ui/badge";
import { TooltipProvider } from "@/components/ui/tooltip";

describe("shared UI & feedback components", () => {
  it("renders status and priority badges with text labels", () => {
    render(
      <div>
        <StatusBadge status="in_progress" />
        <PriorityBadge priority="urgent" />
      </div>
    );
    expect(screen.getByText("In Progress")).toBeInTheDocument();
    expect(screen.getByText("Urgent")).toBeInTheDocument();
  });

  it("renders DemoDataBadge label cleanly", () => {
    render(
      <TooltipProvider>
        <DemoDataBadge />
      </TooltipProvider>
    );
    expect(screen.getByText("Demo data")).toBeInTheDocument();
  });

  it("renders EmptyState and ErrorState without retry on 403", () => {
    const onRetry = vi.fn();
    render(
      <div>
        <EmptyState
          icon={Folder}
          title="No projects yet"
          description="Create your first project."
        />
        <ErrorState status={403} message="Forbidden action" onRetry={onRetry} />
      </div>
    );
    expect(screen.getByText("No projects yet")).toBeInTheDocument();
    expect(screen.getByText("Access restricted")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /try again/i })).toBeNull();
  });
});
