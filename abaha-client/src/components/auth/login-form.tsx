"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ROUTES } from "@/constants/routes";
import { useAuth } from "@/hooks/use-auth";
import { field, initialAuthFormState, safeRedirectPath, toAuthFormError, type AuthFormState } from "./auth-form-state";

export function LoginForm() {
  const { login } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [state, formAction, pending] = useActionState(async (_prev: AuthFormState, formData: FormData) => {
    const values = { email: field(formData, "email"), password: field(formData, "password") };
    try {
      await login(values);
      router.replace(safeRedirectPath(searchParams.get("next")));
      return initialAuthFormState;
    } catch (error) {
      return toAuthFormError(error, { email: values.email });
    }
  }, initialAuthFormState);

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      {state.error && <Alert variant="error">{state.error}</Alert>}
      <Input
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state.values.email}
        error={state.fieldErrors.email}
      />
      <Input
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        error={state.fieldErrors.password}
      />
      <Button type="submit" loading={pending} className="mt-2 w-full">
        Sign in
      </Button>
      <p className="text-center text-sm text-subtle">
        No account yet?{" "}
        <Link href={ROUTES.REGISTER} className="font-medium text-brand hover:underline">
          Create one
        </Link>
      </p>
    </form>
  );
}
