import { afterEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";

describe("apiRequest client", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns parsed JSON on success", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: "proj-1", name: "Website" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const data = await apiRequest<{ id: string; name: string }>(
      "/organizations/org-1/projects"
    );
    expect(data).toEqual({ id: "proj-1", name: "Website" });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/proxy/organizations/org-1/projects",
      expect.objectContaining({ credentials: "same-origin" })
    );
  });

  it("handles 204 No Content without parsing JSON", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(null, { status: 204 })
    );
    vi.stubGlobal("fetch", fetchMock);

    const res = await apiRequest<void>("/organizations/org-1", {
      method: "DELETE",
    });
    expect(res).toBeUndefined();
  });

  it("parses JSON { error } and plain-text middleware errors into ApiError", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: "duplicate slug" }), {
          status: 409,
          headers: { "Content-Type": "application/json" },
        })
      )
    );

    await expect(apiRequest("/organizations")).rejects.toMatchObject({
      name: "ApiError",
      status: 409,
      message: "duplicate slug",
    });

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response("Forbidden\n", {
          status: 403,
          headers: { "Content-Type": "text/plain" },
        })
      )
    );

    await expect(apiRequest("/organizations/org-1/invitations")).rejects.toThrow(
      ApiError
    );
  });

  it("uses single-flight refresh on concurrent 401 responses and retries once", async () => {
    let profileCalls = 0;
    let refreshCalls = 0;

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === "/api/auth/refresh") {
        refreshCalls += 1;
        return new Response(JSON.stringify({ authenticated: true }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      profileCalls += 1;
      if (profileCalls <= 2) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });

    vi.stubGlobal("fetch", fetchMock);

    const [a, b] = await Promise.all([
      apiRequest<{ ok: boolean }>("/profile"),
      apiRequest<{ ok: boolean }>("/organizations"),
    ]);

    expect(a.ok).toBe(true);
    expect(b.ok).toBe(true);
    expect(refreshCalls).toBe(1);
    expect(profileCalls).toBe(4);
  });

  it("forwards AbortSignal to fetch", async () => {
    const controller = new AbortController();
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify([]), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    await apiRequest("/organizations", { signal: controller.signal });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/proxy/organizations",
      expect.objectContaining({ signal: controller.signal })
    );
  });
});
