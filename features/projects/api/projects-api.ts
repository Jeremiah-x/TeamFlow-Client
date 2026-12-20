import { apiRequest } from "@/lib/api/client";
import type {
  CreateProjectRequestDTO,
  ProjectResponseDTO,
  UpdateProjectRequestDTO,
} from "@/types/api";

export const projectsApi = {
  list(
    organizationId: string,
    signal?: AbortSignal
  ): Promise<ProjectResponseDTO[]> {
    return apiRequest<ProjectResponseDTO[]>(
      `/organizations/${organizationId}/projects`,
      {
        method: "GET",
        signal,
      }
    );
  },

  getById(
    organizationId: string,
    projectId: string,
    signal?: AbortSignal
  ): Promise<ProjectResponseDTO> {
    return apiRequest<ProjectResponseDTO>(
      `/organizations/${organizationId}/projects/${projectId}`,
      {
        method: "GET",
        signal,
      }
    );
  },

  create(
    organizationId: string,
    payload: CreateProjectRequestDTO
  ): Promise<ProjectResponseDTO> {
    return apiRequest<ProjectResponseDTO>(
      `/organizations/${organizationId}/projects`,
      {
        method: "POST",
        body: payload,
      }
    );
  },

  update(
    organizationId: string,
    projectId: string,
    payload: UpdateProjectRequestDTO
  ): Promise<ProjectResponseDTO> {
    return apiRequest<ProjectResponseDTO>(
      `/organizations/${organizationId}/projects/${projectId}`,
      {
        method: "PUT",
        body: payload,
      }
    );
  },

  remove(organizationId: string, projectId: string): Promise<void> {
    return apiRequest<void>(
      `/organizations/${organizationId}/projects/${projectId}`,
      {
        method: "DELETE",
      }
    );
  },
};
