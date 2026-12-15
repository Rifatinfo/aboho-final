"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { ROUTES } from "@/constants/routes";
import { ApiError, getErrorMessage } from "@/lib/api-client";
import { authService } from "@/services/auth.service";
import { passwordProblems } from "@/utils/password";


function ResetForm() {
  const token = useSearchParams().get("token") ?? "";
  const router = useRouter();
  const toast = useToast();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(token ? null : "This reset link is incomplete. Ask for a new one.");
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    const problem = passwordProblems(password);
    if (problem) next.password = problem;
    if (confirm !== password) next.confirm = "The passwords do not match";
    setErrors(next);
    if (Object.keys(next).length || !token) return;
    setSubmitting(true);
    try {
      await authService.resetPassword(token, password);
      toast.success("Password updated", "Sign in with your new password.");
      router.replace(ROUTES.LOGIN);
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors);
      setFormError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold">Choose a new password</h1>
      {formError && (
        <p role="alert" className="mt-5 rounded-md border border-danger/30 bg-danger-soft px-3 py-2.5 text-[13px] text-danger">
          {formError}
        </p>
      )}
      <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
        <Field label="New password" error={errors.password} help="At least 8 characters, with upper- and lowercase letters and a number.">
          {(id, d) => <Input id={id} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={Boolean(errors.password)} aria-describedby={d} />}
        </Field>
        <Field label="Repeat password" error={errors.confirm}>
          {(id, d) => <Input id={id} type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} aria-invalid={Boolean(errors.confirm)} aria-describedby={d} />}
        </Field>
        <Button type="submit" variant="primary" className="h-10 w-full justify-center" loading={submitting} disabled={!token}>
          Save password
        </Button>
        <Link href={ROUTES.FORGOT_PASSWORD} className="block text-center text-[13px] font-medium text-brand hover:underline">
          Get a new link
        </Link>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetForm />
    </Suspense>
  );
}
