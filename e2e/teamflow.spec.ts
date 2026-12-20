import { expect, test } from "@playwright/test";

test("critical user journey: sign in, create org & project, create & update task, sign out", async ({
  page,
}) => {
  let loggedIn = false;
  const orgs: Array<{
    id: string;
    name: string;
    slug: string;
    created_at: string;
    updated_at: string;
  }> = [];
  const projects: Array<{
    id: string;
    organization_id: string;
    name: string;
    description: string;
    created_at: string;
    updated_at: string;
  }> = [];
  const tasks: Array<{
    id: string;
    organization_id: string;
    project_id: string;
    title: string;
    description: string;
    status: string;
    priority: string;
    assignee_id: string | null;
    due_date: string | null;
    created_at: string;
    updated_at: string;
  }> = [];

  const user = {
    id: "user-1",
    user_id: "user-1",
    email: "john@acme.test",
    full_name: "John Doe",
    created_at: "2026-12-20T09:00:00Z",
    updated_at: "2026-12-20T09:00:00Z",
  };

  await page.route("**/api/auth/**", async (route) => {
    const url = route.request().url();
    if (url.endsWith("/api/auth/login")) {
      loggedIn = true;
      await page.context().addCookies([
        {
          name: "tf_access_token",
          value: "e2e-token",
          domain: "localhost",
          path: "/",
          httpOnly: true,
        },
      ]);
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ authenticated: true }),
      });
      return;
    }
    if (url.endsWith("/api/auth/session")) {
      if (!loggedIn) {
        await route.fulfill({
          status: 401,
          contentType: "application/json",
          body: JSON.stringify({ authenticated: false }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ authenticated: true, user }),
      });
      return;
    }
    if (url.endsWith("/api/auth/logout")) {
      loggedIn = false;
      await page.context().clearCookies();
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true, serverRevoked: true }),
      });
      return;
    }
    await route.continue();
  });

  await page.route("**/api/proxy/**", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname.replace(/^\/api\/proxy/, "");
    const method = req.method();

    if (path === "/organizations" && method === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(orgs),
      });
      return;
    }

    if (path === "/organizations" && method === "POST") {
      const body = JSON.parse(req.postData() ?? "{}");
      const created = {
        id: "org-1",
        name: body.name,
        slug: body.slug,
        created_at: "2026-12-20T09:05:00Z",
        updated_at: "2026-12-20T09:05:00Z",
      };
      orgs.push(created);
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify(created),
      });
      return;
    }

    if (path === "/organizations/org-1/members" && method === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          {
            organization_id: "org-1",
            user_id: "user-1",
            email: "john@acme.test",
            full_name: "John Doe",
            role: "admin",
            joined_at: "2026-12-20T09:05:00Z",
          },
        ]),
      });
      return;
    }

    if (path === "/organizations/org-1/projects" && method === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(projects),
      });
      return;
    }

    if (path === "/organizations/org-1/projects" && method === "POST") {
      const body = JSON.parse(req.postData() ?? "{}");
      const proj = {
        id: "proj-1",
        organization_id: "org-1",
        name: body.name,
        description: body.description ?? "",
        created_at: "2026-12-20T09:10:00Z",
        updated_at: "2026-12-20T09:10:00Z",
      };
      projects.push(proj);
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify(proj),
      });
      return;
    }

    if (path === "/organizations/org-1/projects/proj-1" && method === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(projects[0]),
      });
      return;
    }

    if (path === "/organizations/org-1/projects/proj-1/tasks" && method === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: tasks,
          pagination: { limit: 20, offset: 0, total: tasks.length },
        }),
      });
      return;
    }

    if (path === "/organizations/org-1/projects/proj-1/tasks" && method === "POST") {
      const body = JSON.parse(req.postData() ?? "{}");
      const task = {
        id: "task-1",
        organization_id: "org-1",
        project_id: "proj-1",
        title: body.title,
        description: body.description ?? "",
        status: body.status ?? "todo",
        priority: body.priority ?? "medium",
        assignee_id: body.assignee_id ?? null,
        due_date: body.due_date ?? null,
        created_at: "2026-12-20T09:15:00Z",
        updated_at: "2026-12-20T09:15:00Z",
      };
      tasks.push(task);
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify(task),
      });
      return;
    }

    if (
      path === "/organizations/org-1/projects/proj-1/tasks/task-1/status" &&
      method === "PATCH"
    ) {
      const body = JSON.parse(req.postData() ?? "{}");
      tasks[0].status = body.status;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(tasks[0]),
      });
      return;
    }

    if (path.endsWith("/activities")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: [],
          pagination: { limit: 20, offset: 0, total: 0 },
        }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([]),
    });
  });

  // 1. Sign in
  await page.goto("/login");
  await expect(page.getByRole("button", { name: /^sign in$/i })).toBeEnabled();
  await page.getByLabel(/email address/i).fill("john@acme.test");
  await page.getByLabel(/password/i, { exact: false }).first().fill("password123");
  await page.getByRole("button", { name: /^sign in$/i }).click();

  // 2. Onboarding -> create workspace
  await expect(page).toHaveURL(/\/app\/onboarding/);
  await page.getByLabel(/organization name/i).fill("Acme Technologies");
  await page.getByRole("button", { name: /create workspace/i }).click();

  // 3. Dashboard loads with greeting and Demo badges
  await expect(page).toHaveURL(/\/app$/);
  await expect(
    page.getByRole("heading", { name: /Welcome back, John!/i })
  ).toBeVisible();

  // 4. Create project
  await page.getByRole("button", { name: /new project/i }).first().click();
  await page.getByLabel(/project name/i).fill("API Development");
  await page.getByRole("button", { name: /create project/i }).click();

  // 5. Navigate to project, create a task, and update its status
  await page.getByRole("link", { name: /API Development/i }).first().click();
  await expect(page).toHaveURL(/\/app\/projects\/proj-1/);
  await page.getByRole("button", { name: /new task/i }).click();
  await page.getByLabel(/^title$/i).fill("Implement auth flow");
  await page.getByRole("button", { name: /create task/i }).click();

  await expect(
    page.getByRole("button", { name: "Implement auth flow", exact: true })
  ).toBeVisible();

  await page.getByLabel("Status for Implement auth flow").click();
  await page.getByRole("option", { name: "Completed" }).click();
  await expect(page.getByLabel("Status for Implement auth flow")).toContainText(
    "Completed"
  );

  // 6. Sign out via user menu and verify protected route redirects to login
  await page.getByRole("button", { name: /open user menu/i }).click();
  await page.getByRole("menuitem", { name: /log out/i }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/app");
  await expect(page).toHaveURL(/\/login/);
});
