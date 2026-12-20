"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, useSyncExternalStore, type FormEvent } from "react";
import { GoogleIcon } from "@/components/icons/google-icon";
import { Button } from "@/components/ui/button";
import { Field, Input, PasswordInput } from "@/components/ui/field";
import { API_ENDPOINTS } from "@/constants/api-endpoints";
import { ROUTES } from "@/constants/routes";
import { useAuth } from "@/hooks/use-auth";
import { ApiError, getErrorMessage } from "@/lib/api-client";
import { env } from "@/lib/env";

const GOOGLE_ERRORS: Record<string, string> = {
  google_unavailable: "Google sign-in is not configured yet. Use your email and password.",
  google_cancelled: "Google sign-in was cancelled.",
  google_failed: "Google sign-in failed. Try again or use your email and password.",
  google_unverified: "Your Google email is not verified.",
  account_disabled: "This account has been deactivated. Ask an admin to reactivate it.",
  forbidden: "This account does not have access to the admin portal.",
};

// The page's origin, read without a hydration mismatch: "" while server
// rendering and hydrating, the real origin right after.
const noopSubscribe = () => () => {};
const useOrigin = () => useSyncExternalStore(noopSubscribe, () => window.location.origin, () => "");

/** Only same-site admin or writer paths are accepted as a post-login destination. */
function safeNext(value: string | null) {
  return value && (value.startsWith("/admin/") || value.startsWith("/writer/")) && !value.startsWith("//") ? value : null;
}

/** Writers land in their workspace, staff in the portal, unless a matching page was asked for. */
function destination(role: string, next: string | null) {
  const isWriter = role === "WRITER";
  if (next && next.startsWith(isWriter ? "/writer/" : "/admin/")) return next;
  return isWriter ? ROUTES.WRITER_HOME : ROUTES.HOME;
}

function LoginForm() {
  const { login } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(GOOGLE_ERRORS[params.get("error") ?? ""] ?? null);
  const [submitting, setSubmitting] = useState(false);
  const origin = useOrigin();

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) nextErrors.email = "Enter a valid email address";
    if (!password) nextErrors.password = "Enter your password";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSubmitting(true);
    setFormError(null);
    try {
      const user = await login({ email: email.trim(), password });
      router.replace(destination(user.role, next));
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.fieldErrors).length) setErrors(error.fieldErrors);
      setFormError(getErrorMessage(error, "Sign-in failed"));
    } finally {
      setSubmitting(false);
    }
  };

  const googleHref = `${env.apiUrl}${API_ENDPOINTS.AUTH.GOOGLE}?scope=admin&redirect=${encodeURIComponent(
    origin ? `${origin}${next ?? ROUTES.HOME}` : "",
  )}`;

  return (
    <div>
      <h1 className="text-2xl font-semibold text-ink">Sign in</h1>
      <p className="mt-1.5 text-[13.5px] text-muted">For writers, editors, content managers and admins of আবহ.</p>

      {formError && (
        <p role="alert" className="mt-5 rounded-md border border-danger/30 bg-danger-soft px-3 py-2.5 text-[13px] text-danger">
          {formError}
        </p>
      )}

      <a
        href={googleHref}
        className="mt-6 flex h-10 w-full items-center justify-center gap-2.5 rounded-md border border-line bg-surface text-sm font-medium hover:bg-paper"
      >
        <GoogleIcon className="h-4 w-4" />
        Continue with Google
      </a>

      <div className="my-5 flex items-center gap-3 text-[12px] text-faint">
        <span className="h-px flex-1 bg-line" />
        or with email
        <span className="h-px flex-1 bg-line" />
      </div>

      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <Field label="Email" error={errors.email}>
          {(id, describedBy) => (
            <Input
              id={id}
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={describedBy}
            />
          )}
        </Field>
        <Field
          label="Password"
          error={errors.password}
          aside={
            <Link href={ROUTES.FORGOT_PASSWORD} className="text-[12.5px] font-medium text-brand hover:underline">
              Forgot password?
            </Link>
          }
        >
          {(id, describedBy) => (
            <PasswordInput
              id={id}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={describedBy}
            />
          )}
        </Field>
        <Button type="submit" variant="primary" className="h-10 w-full justify-center" loading={submitting}>
          Sign in
        </Button>
      </form>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
