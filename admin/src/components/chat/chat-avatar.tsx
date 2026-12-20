import type { ChatUser } from "@/types/chat";
import { cn } from "@/utils/cn";
import { initials } from "@/utils/format";

/** Profile picture (or initials) with the green "active now" dot. */
export function ChatAvatar({
  user,
  size = 36,
  showStatus = true,
  className,
}: {
  user: Pick<ChatUser, "name" | "avatar" | "online">;
  size?: number;
  showStatus?: boolean;
  className?: string;
}) {
  const dot = Math.max(9, Math.round(size * 0.28));
  return (
    <span className={cn("relative inline-flex shrink-0", className)} style={{ width: size, height: size }}>
      {user.avatar ? (
        // eslint-disable-next-line @next/next/no-img-element -- small avatar from the API's image host
        <img src={user.avatar.url} alt="" width={size} height={size} className="h-full w-full rounded-full object-cover" />
      ) : (
        <span
          className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-brand to-[#1f7fa3] font-semibold text-white"
          style={{ fontSize: Math.max(10, Math.round(size * 0.36)) }}
          aria-hidden="true"
        >
          {initials(user.name)}
        </span>
      )}
      {showStatus && user.online && (
        <span
          className="absolute bottom-0 right-0 rounded-full border-2 border-surface bg-[#31a24c]"
          style={{ width: dot, height: dot }}
          aria-label="Online"
          role="img"
        />
      )}
    </span>
  );
}
