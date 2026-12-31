export const API_ENDPOINTS = {
  HEALTH: "/health",
  AUTH: {
    LOGIN: "/auth/login",
    REFRESH: "/auth/refresh",
    LOGOUT: "/auth/logout",
    ME: "/auth/me",
    FORGOT_PASSWORD: "/auth/forgot-password",
    RESET_PASSWORD: "/auth/reset-password",
    CHANGE_PASSWORD: "/auth/change-password",
    /** Browser navigation (not fetch): the API redirects to Google and back. */
    GOOGLE: "/auth/google",
  },
} as const;

export const MAX_IMAGE_SIZE_MB = 5;
export const MAX_IMAGES_PER_UPLOAD = 10;
export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

/** An article's animation package. Must match the API's MAX_INTERACTIVE_UPLOAD_BYTES. */
export const MAX_INTERACTIVE_SIZE_MB = 20;

/** Audio for content (article narration). Must match the API's MAX_AUDIO_SIZE_MB. */
export const MAX_AUDIO_SIZE_MB = 40;
export const ACCEPTED_AUDIO_EXTENSIONS = [".mp3", ".m4a", ".aac", ".ogg", ".oga", ".opus", ".wav", ".webm", ".flac"];
