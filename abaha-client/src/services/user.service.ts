import { API_ENDPOINTS } from "@/constants/api-endpoints";
import { api } from "@/lib/api-client";
import type { User } from "@/types/user";

export const userService = {
  async updateProfile(input: { name: string }) {
    const { data } = await api.patch<User>(API_ENDPOINTS.USERS.ME, input);
    return data;
  },

  async updateAvatar(file: File) {
    const form = new FormData();
    form.append("avatar", file);
    const { data } = await api.patch<User>(API_ENDPOINTS.USERS.MY_AVATAR, form);
    return data;
  },

  async removeAvatar() {
    const { data } = await api.delete<User>(API_ENDPOINTS.USERS.MY_AVATAR);
    return data;
  },
};
