import { API_ENDPOINTS } from "@/constants/api-endpoints";
import { api } from "@/lib/api-client";
import type { AuthPayload, LoginInput, RegisterInput, User } from "@/types/user";

export const authService = {
  async register(input: RegisterInput) {
    const { data } = await api.post<AuthPayload>(API_ENDPOINTS.AUTH.REGISTER, input);
    return data.user;
  },

  async login(input: LoginInput) {
    const { data } = await api.post<AuthPayload>(API_ENDPOINTS.AUTH.LOGIN, input);
    return data.user;
  },

  async logout() {
    await api.post<null>(API_ENDPOINTS.AUTH.LOGOUT);
  },

  async getCurrentUser(signal?: AbortSignal) {
    const { data } = await api.get<User>(API_ENDPOINTS.AUTH.ME, { signal });
    return data;
  },
};
