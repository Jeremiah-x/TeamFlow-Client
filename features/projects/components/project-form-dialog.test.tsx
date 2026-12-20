import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import { ProjectFormDialog } from "@/features/projects/components/project-form-dialog";
import { makeQueryClient } from "@/lib/query/query-client";

describe("ProjectFormDialog", () => {
  it("creates a project via POST /api/proxy/organizations/:id/projects", async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    const onOpenChange = vi.fn();

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          id: "proj-1",
          organization_id: "org-1",
          name: "Website Redesign",
          description: "Q1 marketing refresh",
          created_at: "2026-12-20T10:00:00Z",
          updated_at: "2026-12-20T10:00:00Z",
        }),
        { status: 201, headers: { "Content-Type": "application/json" } }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    const qc = makeQueryClient();
    render(
      <QueryClientProvider client={qc}>
        <ProjectFormDialog
          open
          onOpenChange={onOpenChange}
          organizationId="org-1"
          onSaved={onSaved}
        />
      </QueryClientProvider>
    );

    await user.type(screen.getByLabelText(/project name/i), "Website Redesign");
    await user.type(screen.getByLabelText(/description/i), "Q1 marketing refresh");
    await user.click(screen.getByRole("button", { name: /create project/i }));

    await waitFor(() => {
      expect(onSaved).toHaveBeenCalledWith(
        expect.objectContaining({ id: "proj-1", name: "Website Redesign" })
      );
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/proxy/organizations/org-1/projects",
      expect.objectContaining({ method: "POST" })
    );
  });

  it("displays inline conflict message on 409 duplicate project name", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: "a project with this name already exists" }), {
          status: 409,
          headers: { "Content-Type": "application/json" },
        })
      )
    );

    const qc = makeQueryClient();
    render(
      <QueryClientProvider client={qc}>
        <ProjectFormDialog
          open
          onOpenChange={vi.fn()}
          organizationId="org-1"
        />
      </QueryClientProvider>
    );

    await user.type(screen.getByLabelText(/project name/i), "Website Redesign");
    await user.click(screen.getByRole("button", { name: /create project/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/project with this name already exists/i)
      ).toBeInTheDocument();
    });
  });
});
