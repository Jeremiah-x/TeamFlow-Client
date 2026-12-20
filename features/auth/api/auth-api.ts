import { apiRequest, bffRequest } from "@/lib/api/client";
import type {
  ChangePasswordRequestDTO,
  LoginRequestDTO,
  ProfileResponseDTO,
  RegisterRequestDTO,
  RegisterResponseDTO,
  UpdateProfileRequestDTO,
} from "@/types/api";

export interface SessionResponse {
  authenticated: boolean;
  user?: ProfileResponseDTO;
}

export interface LogoutResponse {
  ok: boolean;
  serverRevoked: boolean;
}

export const authApi = {
  register(payload: RegisterRequestDTO): Promise<RegisterResponseDTO> {
    return bffRequest<RegisterResponseDTO>("/auth/register", {
      method: "POST",
      body: payload,
    });
  },

  login(payload: LoginRequestDTO): Promise<{ authenticated: boolean }> {
    return bffRequest<{ authenticated: boolean }>("/auth/login", {
      method: "POST",
      body: payload,
    });
  },

  logout(): Promise<LogoutResponse> {
    return bffRequest<LogoutResponse>("/auth/logout", {
      method: "POST",
    });
  },

  getSession(signal?: AbortSignal): Promise<SessionResponse> {
    return bffRequest<SessionResponse>("/auth/session", {
      method: "GET",
      signal,
    });
  },

  getProfile(signal?: AbortSignal): Promise<ProfileResponseDTO> {
    return apiRequest<ProfileResponseDTO>("/profile", {
      method: "GET",
      signal,
    });
  },

  updateProfile(payload: UpdateProfileRequestDTO): Promise<ProfileResponseDTO> {
    return apiRequest<ProfileResponseDTO>("/profile", {
      method: "PUT",
      body: payload,
    });
  },

  changePassword(payload: ChangePasswordRequestDTO): Promise<void> {
    return apiRequest<void>("/profile/password", {
      method: "PUT",
      body: payload,
    });
  },
};
