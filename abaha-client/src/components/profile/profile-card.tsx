"use client";

import { useRef, useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ACCEPTED_IMAGE_TYPES, MAX_IMAGE_SIZE_MB } from "@/constants/api-endpoints";
import { useAuth } from "@/hooks/use-auth";
import { ApiError, getErrorMessage } from "@/lib/api-client";
import { userService } from "@/services/user.service";
import type { User } from "@/types/user";
import { formatDate } from "@/utils/format";

type Feedback = { type: "error" | "success"; message: string } | null;

export function ProfileCard({ user }: { user: User }) {
  const { setUser } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [avatarPending, setAvatarPending] = useState(false);
  const [namePending, setNamePending] = useState(false);
  const [nameError, setNameError] = useState<string>();
  const [feedback, setFeedback] = useState<Feedback>(null);

  async function runAvatarAction(action: () => Promise<User>, successMessage: string) {
    setAvatarPending(true);
    setFeedback(null);
    try {
      setUser(await action());
      setFeedback({ type: "success", message: successMessage });
    } catch (error) {
      setFeedback({ type: "error", message: getErrorMessage(error) });
    } finally {
      setAvatarPending(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleAvatarChange(file: File | undefined) {
    if (!file) return;
    if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) {
      setFeedback({ type: "error", message: `Avatar must be ${MAX_IMAGE_SIZE_MB} MB or smaller.` });
      return;
    }
    void runAvatarAction(() => userService.updateAvatar(file), "Avatar updated");
  }

  async function handleNameSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("name") ?? "").trim();
    setNamePending(true);
    setNameError(undefined);
    setFeedback(null);
    try {
      setUser(await userService.updateProfile({ name }));
      setFeedback({ type: "success", message: "Profile updated" });
    } catch (error) {
      if (error instanceof ApiError && error.fieldErrors.name) setNameError(error.fieldErrors.name);
      else setFeedback({ type: "error", message: getErrorMessage(error) });
    } finally {
      setNamePending(false);
    }
  }

  return (
    <Card title="Profile" description="Your account details and profile picture.">
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center gap-5">
          <Avatar name={user.name} src={user.avatar?.url} size={80} />
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" loading={avatarPending} onClick={() => fileInputRef.current?.click()}>
                {user.avatar ? "Change avatar" : "Upload avatar"}
              </Button>
              {user.avatar && (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={avatarPending}
                  onClick={() => void runAvatarAction(userService.removeAvatar, "Avatar removed")}
                >
                  Remove
                </Button>
              )}
            </div>
            <p className="text-xs text-subtle">Stored in cdn-all-images/users · max {MAX_IMAGE_SIZE_MB} MB</p>
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED_IMAGE_TYPES.join(",")}
              className="sr-only"
              tabIndex={-1}
              aria-hidden
              onChange={(event) => handleAvatarChange(event.target.files?.[0])}
            />
          </div>
        </div>

        {feedback && <Alert variant={feedback.type}>{feedback.message}</Alert>}

        <form onSubmit={handleNameSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Input label="Name" name="name" defaultValue={user.name} key={user.name} required error={nameError} />
          </div>
          <Button type="submit" variant="secondary" loading={namePending}>
            Save
          </Button>
        </form>

        <dl className="grid gap-4 border-t border-line pt-5 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-subtle">Email</dt>
            <dd className="mt-0.5 font-medium break-all">{user.email}</dd>
          </div>
          <div>
            <dt className="text-subtle">Role</dt>
            <dd className="mt-0.5 font-medium">{user.role}</dd>
          </div>
          <div>
            <dt className="text-subtle">Member since</dt>
            <dd className="mt-0.5 font-medium">{formatDate(user.createdAt)}</dd>
          </div>
        </dl>
      </div>
    </Card>
  );
}
