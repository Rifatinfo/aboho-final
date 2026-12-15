"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { ROUTES } from "@/constants/routes";
import { getErrorMessage } from "@/lib/api-client";
import { authService } from "@/services/auth.service";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [devLink, setDevLink] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError("Enter a valid email address");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const response = await authService.forgotPassword(email.trim());
      setDevLink(response.data?.devResetUrl ?? null);
      setSent(true);
    } catch (err) {
      setError(getErrorMessage(err, "Could not start the reset"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold">Reset your password</h1>
      {sent ? (
        <div className="mt-5 space-y-4 text-[13.5px] leading-relaxed text-ink-2">
          <p>
            If <strong>{email}</strong> belongs to a staff account, a reset link has been issued. It works once and expires in one hour.
          </p>
          <p className="text-muted">
            This installation has no email service yet, so links are not mailed. Ask an admin to open <em>Users</em> and use “Reset link” for
            your account.
          </p>
          {devLink && (
            <p className="rounded-md border border-warn/30 bg-warn-soft px-3 py-2.5 text-[13px]">
              Development mode:{" "}
              <a href={devLink} className="font-medium text-brand underline">
                open your reset link
              </a>
            </p>
          )}
          <Link href={ROUTES.LOGIN} className="inline-block font-medium text-brand hover:underline">
            Back to sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
          <p className="text-[13.5px] text-muted">Enter the email of your staff account.</p>
          <Field label="Email" error={error}>
            {(id, describedBy) => (
              <Input id={id} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={Boolean(error)} aria-describedby={describedBy} />
            )}
          </Field>
          <Button type="submit" variant="primary" className="h-10 w-full justify-center" loading={submitting}>
            Get a reset link
          </Button>
          <Link href={ROUTES.LOGIN} className="block text-center text-[13px] font-medium text-brand hover:underline">
            Back to sign in
          </Link>
        </form>
      )}
    </div>
  );
}
