import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import LoginPage from "@/app/(public)/login/page";
import RegisterPage from "@/app/(public)/register/page";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/features/auth/hooks/use-auth";
import { makeQueryClient } from "@/lib/query/query-client";

const replaceMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock, push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

function renderWithProviders(ui: React.ReactNode) {
  const qc = makeQueryClient();
  return render(
    <QueryClientProvider client={qc}>
      <TooltipProvider>
        <AuthProvider>{ui}</AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

describe("Login and Register flows", () => {
  beforeEach(() => {
    replaceMock.mockReset();
    vi.restoreAllMocks();
  });

  it("displays generic invalid-credential message on 401 login failure", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        if (String(input) === "/api/auth/session") {
          return new Response(JSON.stringify({ authenticated: false }), {
            status: 401,
          });
        }
        return new Response(JSON.stringify({ error: "invalid email or password" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      })
    );

    renderWithProviders(<LoginPage />);

    await user.type(screen.getByLabelText(/email address/i), "john@example.com");
    await user.type(screen.getByLabelText(/password/i, { selector: "input" }), "wrongpass");
    await user.click(screen.getByRole("button", { name: /^sign in$/i }));

    await waitFor(() => {
      expect(
        screen.getByText("Email or password is incorrect.")
      ).toBeInTheDocument();
    });
  });

  it("handles 409 conflict on registration without losing email", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        if (String(input) === "/api/auth/session") {
          return new Response(JSON.stringify({ authenticated: false }), {
            status: 401,
          });
        }
        return new Response(JSON.stringify({ error: "email already exists" }), {
          status: 409,
          headers: { "Content-Type": "application/json" },
        });
      })
    );

    renderWithProviders(<RegisterPage />);

    await user.type(screen.getByLabelText(/full name/i), "John Doe");
    await user.type(screen.getByLabelText(/work email/i), "john@example.com");
    await user.type(screen.getByLabelText(/^password$/i), "password123");
    await user.type(screen.getByLabelText(/confirm password/i), "password123");
    await user.click(screen.getByRole("button", { name: /create account/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/already registered/i)
      ).toBeInTheDocument();
    });
    expect(screen.getByLabelText(/work email/i)).toHaveValue("john@example.com");
  });
});
