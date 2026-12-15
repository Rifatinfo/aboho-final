import { z } from "zod";

const email = z.email("Enter a valid email address").trim().toLowerCase().max(255);

export const registerBodySchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email,
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password must be at most 72 characters") // bcrypt only uses the first 72 bytes
    .regex(/[a-z]/, "Password must contain a lowercase letter")
    .regex(/[A-Z]/, "Password must contain an uppercase letter")
    .regex(/\d/, "Password must contain a number"),
});

export const loginBodySchema = z.object({
  email,
  password: z.string().min(1, "Password is required").max(72),
});

export const googleStartQuerySchema = z.object({
  // Where to send the browser after sign-in; its origin must be in CLIENT_URL.
  redirect: z.url().max(2048),
  // "admin": only existing, active ADMIN accounts may sign in; nothing is created.
  // "user": unknown Google accounts get a new USER account.
  scope: z.enum(["admin", "user"]).default("user"),
});

// Google adds its own parameters (scope, authuser, prompt, ...); only these matter.
export const googleCallbackQuerySchema = z.object({
  code: z.string().max(2048).optional(),
  state: z.string().max(512).optional(),
  error: z.string().max(256).optional(),
});

/** Shape of the short-lived OAuth cookie, re-validated on the way back in. */
export const googleOAuthStateSchema = z.object({
  state: z.string().min(32),
  codeVerifier: z.string().min(43),
  redirectTo: z.url(),
  scope: z.enum(["admin", "user"]),
});

export const forgotPasswordBodySchema = z.object({ email });

export const resetPasswordBodySchema = z.object({
  token: z.string().min(20).max(200),
  password: registerBodySchema.shape.password,
});

export const changePasswordBodySchema = z.object({
  currentPassword: z.string().max(72).optional(),
  newPassword: registerBodySchema.shape.password,
});

export type ForgotPasswordBody = z.infer<typeof forgotPasswordBodySchema>;
export type ResetPasswordBody = z.infer<typeof resetPasswordBodySchema>;
export type ChangePasswordBody = z.infer<typeof changePasswordBodySchema>;
export type RegisterBody = z.infer<typeof registerBodySchema>;
export type LoginBody = z.infer<typeof loginBodySchema>;
export type GoogleStartQuery = z.infer<typeof googleStartQuerySchema>;
export type GoogleCallbackQuery = z.infer<typeof googleCallbackQuerySchema>;
export type GoogleOAuthState = z.infer<typeof googleOAuthStateSchema>;
