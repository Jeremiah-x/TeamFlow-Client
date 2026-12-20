"use client";

import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ACTIVE_ORG_STORAGE_KEY, useAuth } from "@/features/auth/hooks/use-auth";
import { organizationsApi } from "@/features/organizations/api/organizations-api";
import {
  getOrgPermissions,
  type OrgPermissions,
} from "@/lib/permissions/permissions";
import { queryKeys } from "@/lib/query/query-keys";
import type {
  OrganizationMemberResponseDTO,
  OrganizationResponseDTO,
  OrganizationRole,
} from "@/types/api";

interface OrganizationContextValue {
  organizations: OrganizationResponseDTO[];
  activeOrganization: OrganizationResponseDTO | null;
  activeOrganizationId: string | null;
  currentRole: OrganizationRole | null;
  permissions: OrgPermissions;
  members: OrganizationMemberResponseDTO[];
  isLoadingOrganizations: boolean;
  isLoadingRole: boolean;
  organizationsError: unknown;
  needsOnboarding: boolean;
  needsOrgSelection: boolean;
  switchOrganization: (organizationId: string) => Promise<void>;
  refetchOrganizations: () => Promise<void>;
}

const OrganizationContext = React.createContext<OrganizationContextValue | null>(
  null
);

export function OrganizationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [selectedOrgId, setSelectedOrgId] = React.useState<string | null>(() =>
    typeof window !== "undefined"
      ? window.localStorage.getItem(ACTIVE_ORG_STORAGE_KEY)
      : null
  );

  const orgsQuery = useQuery({
    queryKey: queryKeys.organizations,
    queryFn: ({ signal }) => organizationsApi.list(signal),
    enabled: isAuthenticated,
    staleTime: 60_000,
  });

  const organizations = React.useMemo(
    () => orgsQuery.data ?? [],
    [orgsQuery.data]
  );

  const activeOrganization = React.useMemo<OrganizationResponseDTO | null>(() => {
    if (!orgsQuery.isSuccess || organizations.length === 0) return null;
    if (organizations.length === 1) return organizations[0];
    if (selectedOrgId) {
      return organizations.find((o) => o.id === selectedOrgId) ?? null;
    }
    return null;
  }, [orgsQuery.isSuccess, organizations, selectedOrgId]);

  const activeOrganizationId = activeOrganization?.id ?? null;

  // Keep localStorage aligned with the authoritative resolved organization.
  React.useEffect(() => {
    if (!orgsQuery.isSuccess || typeof window === "undefined") return;
    if (activeOrganizationId) {
      window.localStorage.setItem(ACTIVE_ORG_STORAGE_KEY, activeOrganizationId);
    } else if (organizations.length === 0) {
      window.localStorage.removeItem(ACTIVE_ORG_STORAGE_KEY);
    }
  }, [orgsQuery.isSuccess, activeOrganizationId, organizations.length]);

  const membersQuery = useQuery({
    queryKey: queryKeys.members(activeOrganizationId ?? "none"),
    queryFn: ({ signal }) =>
      organizationsApi.listMembers(activeOrganizationId!, signal),
    enabled: Boolean(isAuthenticated && activeOrganizationId),
    staleTime: 30_000,
  });

  const members = React.useMemo(
    () => membersQuery.data ?? [],
    [membersQuery.data]
  );

  const currentRole = React.useMemo<OrganizationRole | null>(() => {
    if (!user || !members.length) return null;
    const match = members.find((m) => m.user_id === user.user_id);
    return match?.role ?? null;
  }, [members, user]);

  const permissions = React.useMemo(
    () => getOrgPermissions(currentRole),
    [currentRole]
  );

  const switchOrganization = React.useCallback(
    async (organizationId: string) => {
      if (!organizations.some((o) => o.id === organizationId)) return;

      await queryClient.cancelQueries({
        predicate: (query) =>
          query.queryKey[0] === "organization" &&
          query.queryKey[1] !== organizationId,
      });

      queryClient.removeQueries({
        predicate: (query) =>
          query.queryKey[0] === "organization" &&
          query.queryKey[1] !== organizationId,
      });

      if (typeof window !== "undefined") {
        window.localStorage.setItem(ACTIVE_ORG_STORAGE_KEY, organizationId);
      }
      setSelectedOrgId(organizationId);
    },
    [organizations, queryClient]
  );

  const refetchOrganizations = React.useCallback(async () => {
    await orgsQuery.refetch();
  }, [orgsQuery]);

  const needsOnboarding = orgsQuery.isSuccess && organizations.length === 0;
  const needsOrgSelection =
    orgsQuery.isSuccess && organizations.length > 1 && !activeOrganization;

  const value: OrganizationContextValue = {
    organizations,
    activeOrganization,
    activeOrganizationId,
    currentRole,
    permissions,
    members,
    isLoadingOrganizations: orgsQuery.isPending,
    isLoadingRole: Boolean(activeOrganizationId) && membersQuery.isPending,
    organizationsError: orgsQuery.error,
    needsOnboarding,
    needsOrgSelection,
    switchOrganization,
    refetchOrganizations,
  };

  return (
    <OrganizationContext.Provider value={value}>
      {children}
    </OrganizationContext.Provider>
  );
}

export function useOrganizationContext(): OrganizationContextValue {
  const ctx = React.useContext(OrganizationContext);
  if (!ctx) {
    throw new Error(
      "useOrganizationContext must be used within OrganizationProvider"
    );
  }
  return ctx;
}
