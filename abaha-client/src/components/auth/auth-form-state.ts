import { ApiError, getErrorMessage } from "@/lib/api-client";
import { ROUTES } from "@/constants/routes";

export interface AuthFormState {
  error: string | null;
  fieldErrors: Record<string, string>;
  /** Echo the submitted values so the form keeps them after a failed attempt. */
  values: Record<string, string>;
}

export const initialAuthFormState: AuthFormState = { error: null, fieldErrors: {}, values: {} };

export function toAuthFormError(error: unknown, values: Record<string, string>): AuthFormState {
  return {
    error: getErrorMessage(error, "Authentication failed"),
    fieldErrors: error instanceof ApiError ? error.fieldErrors : {},
    values,
  };
}

/** Only allow same-origin relative paths as post-login redirects (no open redirects). */
export function safeRedirectPath(next: string | null): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : ROUTES.DASHBOARD;
}

export const field = (formData: FormData, name: string) => String(formData.get(name) ?? "");
