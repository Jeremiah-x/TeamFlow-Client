import { apiRequest } from "@/lib/api/client";
import type {
  OrganizationMemberResponseDTO,
  UpdateMemberRoleRequestDTO,
} from "@/types/api";

export const membersApi = {
  list(
    organizationId: string,
    signal?: AbortSignal
  ): Promise<OrganizationMemberResponseDTO[]> {
    return apiRequest<OrganizationMemberResponseDTO[]>(
      `/organizations/${organizationId}/members`,
      {
        method: "GET",
        signal,
      }
    );
  },

  getById(
    organizationId: string,
    userId: string,
    signal?: AbortSignal
  ): Promise<OrganizationMemberResponseDTO> {
    return apiRequest<OrganizationMemberResponseDTO>(
      `/organizations/${organizationId}/members/${userId}`,
      {
        method: "GET",
        signal,
      }
    );
  },

  updateRole(
    organizationId: string,
    userId: string,
    payload: UpdateMemberRoleRequestDTO
  ): Promise<OrganizationMemberResponseDTO> {
    return apiRequest<OrganizationMemberResponseDTO>(
      `/organizations/${organizationId}/members/${userId}/role`,
      {
        method: "PUT",
        body: payload,
      }
    );
  },

  removeMember(organizationId: string, userId: string): Promise<void> {
    return apiRequest<void>(
      `/organizations/${organizationId}/members/${userId}`,
      {
        method: "DELETE",
      }
    );
  },

  leaveOrganization(organizationId: string): Promise<void> {
    return apiRequest<void>(`/organizations/${organizationId}/members/me`, {
      method: "DELETE",
    });
  },
};
