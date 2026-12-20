import { apiRequest } from "@/lib/api/client";
import type {
  AcceptInvitationRequestDTO,
  CreateInvitationResponseDTO,
  InvitationResponseDTO,
  InviteMemberRequestDTO,
  OrganizationMemberResponseDTO,
} from "@/types/api";

export const invitationsApi = {
  list(
    organizationId: string,
    signal?: AbortSignal
  ): Promise<InvitationResponseDTO[]> {
    return apiRequest<InvitationResponseDTO[]>(
      `/organizations/${organizationId}/invitations`,
      {
        method: "GET",
        signal,
      }
    );
  },

  create(
    organizationId: string,
    payload: InviteMemberRequestDTO
  ): Promise<CreateInvitationResponseDTO> {
    return apiRequest<CreateInvitationResponseDTO>(
      `/organizations/${organizationId}/invitations`,
      {
        method: "POST",
        body: payload,
      }
    );
  },

  revoke(organizationId: string, invitationId: string): Promise<void> {
    return apiRequest<void>(
      `/organizations/${organizationId}/invitations/${invitationId}`,
      {
        method: "DELETE",
      }
    );
  },

  accept(
    payload: AcceptInvitationRequestDTO
  ): Promise<OrganizationMemberResponseDTO> {
    return apiRequest<OrganizationMemberResponseDTO>("/invitations/accept", {
      method: "POST",
      body: payload,
    });
  },
};
