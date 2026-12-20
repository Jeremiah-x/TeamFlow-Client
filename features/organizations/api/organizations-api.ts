import { apiRequest } from "@/lib/api/client";
import type {
  CreateOrganizationRequestDTO,
  OrganizationMemberResponseDTO,
  OrganizationResponseDTO,
  UpdateOrganizationRequestDTO,
} from "@/types/api";

export const organizationsApi = {
  list(signal?: AbortSignal): Promise<OrganizationResponseDTO[]> {
    return apiRequest<OrganizationResponseDTO[]>("/organizations", {
      method: "GET",
      signal,
    });
  },

  getById(
    organizationId: string,
    signal?: AbortSignal
  ): Promise<OrganizationResponseDTO> {
    return apiRequest<OrganizationResponseDTO>(
      `/organizations/${organizationId}`,
      {
        method: "GET",
        signal,
      }
    );
  },

  create(
    payload: CreateOrganizationRequestDTO
  ): Promise<OrganizationResponseDTO> {
    return apiRequest<OrganizationResponseDTO>("/organizations", {
      method: "POST",
      body: payload,
    });
  },

  update(
    organizationId: string,
    payload: UpdateOrganizationRequestDTO
  ): Promise<OrganizationResponseDTO> {
    return apiRequest<OrganizationResponseDTO>(
      `/organizations/${organizationId}`,
      {
        method: "PUT",
        body: payload,
      }
    );
  },

  remove(organizationId: string): Promise<void> {
    return apiRequest<void>(`/organizations/${organizationId}`, {
      method: "DELETE",
    });
  },

  listMembers(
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
};
