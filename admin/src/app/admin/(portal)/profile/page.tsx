"use client";

import { useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { PageHeader, Panel } from "@/components/ui/kit";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/hooks/use-auth";
import { ApiError, api, getErrorMessage } from "@/lib/api-client";
import { authService } from "@/services/auth.service";
import { formatDateTime, initials } from "@/utils/format";
import { passwordProblems } from "@/utils/password";

export default function ProfilePage() {
  const { user, refresh } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(user?.name ?? "");
  const [savingName, setSavingName] = useState(false);
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({});
  const [savingPw, setSavingPw] = useState(false);
  const [uploading, setUploading] = useState(false);
  if (!user) return null;

  const saveName = async (event: FormEvent) => {
    event.preventDefault();
    if (name.trim().length < 2) return toast.error("Enter at least 2 characters");
    setSavingName(true);
    try {
      await api.patch("/users/me", { name: name.trim() });
      await refresh();
      toast.success("Name updated");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSavingName(false);
    }
  };

  const changePassword = async (event: FormEvent) => {
    event.preventDefault();
    const errors: Record<string, string> = {};
    const problem = passwordProblems(pw.next);
    if (problem) errors.newPassword = problem;
    if (pw.next !== pw.confirm) errors.confirm = "The passwords do not match";
    setPwErrors(errors);
    if (Object.keys(errors).length) return;
    setSavingPw(true);
    try {
      await authService.changePassword(pw.current || undefined, pw.next);
      setPw({ current: "", next: "", confirm: "" });
      toast.success("Password changed");
    } catch (error) {
      if (error instanceof ApiError) setPwErrors(error.fieldErrors);
      toast.error(getErrorMessage(error));
    } finally {
      setSavingPw(false);
    }
  };

  const uploadAvatar = async (file: File) => {
    setUploading(true);
    try {
      const body = new FormData();
      body.append("avatar", file);
      await api.patch("/users/me/avatar", body);
      await refresh();
      toast.success("Photo updated");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Your profile" />
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Account">
          <div className="mb-5 flex items-center gap-4">
            {user.avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={user.avatar.url} alt="" className="h-16 w-16 rounded-full object-cover" />
            ) : (
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand text-lg font-semibold text-white">{initials(user.name)}</span>
            )}
            <div>
              <p className="font-medium">{user.email}</p>
              <p className="mt-1 flex items-center gap-2 text-[13px] text-muted">
                <Badge tone="brand">{user.roleLabel}</Badge> since {formatDateTime(user.createdAt)}
              </p>
              <label className="mt-2 inline-block cursor-pointer text-[13px] font-medium text-brand hover:underline">
                {uploading ? "Uploading…" : "Change photo"}
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && uploadAvatar(e.target.files[0])} />
              </label>
            </div>
          </div>
          <form onSubmit={saveName} className="flex items-end gap-2">
            <Field label="Display name" className="flex-1">
              {(id) => <Input id={id} value={name} onChange={(e) => setName(e.target.value)} />}
            </Field>
            <Button type="submit" loading={savingName}>
              Save name
            </Button>
          </form>
          <div className="mt-6">
            <p className="mb-2 text-[13px] font-medium">What your role can do</p>
            <div className="flex flex-wrap gap-1.5">
              {user.permissions.map((p) => (
                <Badge key={p} tone="outline">
                  {p}
                </Badge>
              ))}
            </div>
          </div>
        </Panel>
        <Panel title="Change password">
          <form onSubmit={changePassword} noValidate className="space-y-4">
            <Field label="Current password" error={pwErrors.currentPassword} help="Leave empty if you only ever signed in with Google.">
              {(id) => <Input id={id} type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw((p) => ({ ...p, current: e.target.value }))} />}
            </Field>
            <Field label="New password" error={pwErrors.newPassword} help="At least 8 characters, with upper- and lowercase letters and a number.">
              {(id) => <Input id={id} type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw((p) => ({ ...p, next: e.target.value }))} />}
            </Field>
            <Field label="Repeat new password" error={pwErrors.confirm}>
              {(id) => <Input id={id} type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw((p) => ({ ...p, confirm: e.target.value }))} />}
            </Field>
            <div className="flex justify-end">
              <Button type="submit" variant="primary" loading={savingPw}>
                Change password
              </Button>
            </div>
          </form>
        </Panel>
      </div>
    </div>
  );
}
