"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ROUTES } from "@/constants/routes";
import { useAuth } from "@/hooks/use-auth";
import { field, initialAuthFormState, toAuthFormError, type AuthFormState } from "./auth-form-state";

export function RegisterForm() {
  const { register } = useAuth();
  const router = useRouter();

  const [state, formAction, pending] = useActionState(async (_prev: AuthFormState, formData: FormData) => {
    const values = {
      name: field(formData, "name"),
      email: field(formData, "email"),
      password: field(formData, "password"),
    };
    try {
      await register(values);
      router.replace(ROUTES.DASHBOARD);
      return initialAuthFormState;
    } catch (error) {
      return toAuthFormError(error, { name: values.name, email: values.email });
    }
  }, initialAuthFormState);

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      {state.error && <Alert variant="error">{state.error}</Alert>}
      <Input
        label="Full name"
        name="name"
        autoComplete="name"
        required
        defaultValue={state.values.name}
        error={state.fieldErrors.name}
      />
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
        autoComplete="new-password"
        required
        hint="At least 8 characters with upper- and lowercase letters and a number."
        error={state.fieldErrors.password}
      />
      <Button type="submit" loading={pending} className="mt-2 w-full">
        Create account
      </Button>
      <p className="text-center text-sm text-subtle">
        Already registered?{" "}
        <Link href={ROUTES.LOGIN} className="font-medium text-brand hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
