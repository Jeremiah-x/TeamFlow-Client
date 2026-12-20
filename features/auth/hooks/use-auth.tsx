"use client";

import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { setUnauthorizedListener } from "@/lib/api/client";
import { queryKeys } from "@/lib/query/query-keys";
import { authApi } from "@/features/auth/api/auth-api";
import type { ProfileResponseDTO } from "@/types/api";

export const ACTIVE_ORG_STORAGE_KEY = "tf_active_org_id";

interface AuthContextValue {
  user: ProfileResponseDTO | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  logout: () => Promise<void>;
  clearLocalSession: (redirectTo?: string) => void;
  refetchSession: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = React.useState(false);

  const sessionQuery = useQuery({
    queryKey: queryKeys.profile,
    queryFn: async ({ signal }) => {
      try {
        const res = await authApi.getSession(signal);
        return res.authenticated && res.user ? res.user : null;
      } catch {
        return null;
      }
    },
    staleTime: 60_000,
    retry: false,
  });

  const clearLocalSession = React.useCallback(
    (redirectTo = "/login") => {
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(ACTIVE_ORG_STORAGE_KEY);
      }
      queryClient.setQueryData(queryKeys.profile, null);
      queryClient.clear();
      if (redirectTo) {
        router.replace(redirectTo);
      }
    },
    [queryClient, router]
  );

  React.useEffect(() => {
    setUnauthorizedListener(() => {
      clearLocalSession("/login");
    });
    return () => setUnauthorizedListener(null);
  }, [clearLocalSession]);

  const logout = React.useCallback(async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      const result = await authApi.logout();
      if (!result.serverRevoked) {
        toast.info(
          "Signed out locally. Server token revocation could not be confirmed."
        );
      } else {
        toast.success("Signed out successfully.");
      }
    } catch {
      toast.info(
        "Signed out locally. Server token revocation could not be confirmed."
      );
    } finally {
      clearLocalSession("/login");
      setIsLoggingOut(false);
    }
  }, [clearLocalSession, isLoggingOut]);

  const refetchSession = React.useCallback(async () => {
    await sessionQuery.refetch();
  }, [sessionQuery]);

  const value: AuthContextValue = {
    user: sessionQuery.data ?? null,
    isLoading: sessionQuery.isPending,
    isAuthenticated: Boolean(sessionQuery.data),
    logout,
    clearLocalSession,
    refetchSession,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
