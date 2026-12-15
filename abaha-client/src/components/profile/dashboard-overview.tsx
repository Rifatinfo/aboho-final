"use client";

import { useAuth } from "@/hooks/use-auth";
import { ProfileCard } from "./profile-card";

export function DashboardOverview() {
  const { user } = useAuth();
  // Rendered inside <RequireAuth>, so the user is present.
  if (!user) return null;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Hello, {user.name.split(" ")[0]}</h1>
        <p className="mt-1 text-sm text-subtle">Manage your profile and uploaded images.</p>
      </div>
      <ProfileCard user={user} />
    </div>
  );
}
