export const API_ENDPOINTS = {
  HEALTH: "/health",
  AUTH: {
    REGISTER: "/auth/register",
    LOGIN: "/auth/login",
    REFRESH: "/auth/refresh",
    LOGOUT: "/auth/logout",
    ME: "/auth/me",
  },
  USERS: {
    ME: "/users/me",
    MY_AVATAR: "/users/me/avatar",
  },
  IMAGES: {
    ROOT: "/images",
    byId: (id: string) => `/images/${encodeURIComponent(id)}`,
  },
} as const;

export const MAX_IMAGE_SIZE_MB = 5;
export const MAX_IMAGES_PER_UPLOAD = 10;
export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
