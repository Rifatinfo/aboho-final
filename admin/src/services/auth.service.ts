import { API_ENDPOINTS } from "@/constants/api-endpoints";
import { api } from "@/lib/api-client";
import type { AuthPayload, LoginInput, StaffUser } from "@/types/user";

// No register(): staff accounts are created by an admin (/admin/users) or by
// `npm run db:seed`, never through self-service signup.
export const authService = {
  async login(input: LoginInput) {
    const { data } = await api.post<AuthPayload>(API_ENDPOINTS.AUTH.LOGIN, input);
    return data.user;
  },

  async logout() {
    await api.post<null>(API_ENDPOINTS.AUTH.LOGOUT);
  },

  /** The signed-in staff member with their permissions (403 for site users). */
  async getStaff(signal?: AbortSignal) {
    const { data } = await api.get<StaffUser>("/cms/me", { signal });
    return data;
  },

  /** The signed-in writer (403 for everyone else). */
  async getWriter(signal?: AbortSignal) {
    const { data } = await api.get<StaffUser>("/writer/me", { signal });
    return data;
  },

  async forgotPassword(email: string) {
    return api.post<{ devResetUrl?: string } | null>(API_ENDPOINTS.AUTH.FORGOT_PASSWORD, { email });
  },

  async resetPassword(token: string, password: string) {
    return api.post<null>(API_ENDPOINTS.AUTH.RESET_PASSWORD, { token, password });
  },

  async changePassword(currentPassword: string | undefined, newPassword: string) {
    return api.post<null>(API_ENDPOINTS.AUTH.CHANGE_PASSWORD, { currentPassword, newPassword });
  },
};
