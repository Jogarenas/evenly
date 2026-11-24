import type { User } from "@/types";
import { cn } from "@/lib/utils";
export function Avatar({
  user,
  size = "md",
}: {
  user: User;
  size?: "sm" | "md" | "lg";
}) {
  return (
    <span
      title={user.name}
      aria-label={user.name}
      className={cn("avatar", `avatar-${size}`, `avatar-${user.color}`)}
    >
      {user.initials}
    </span>
  );
}
export function AvatarGroup({ users }: { users: User[] }) {
  return (
    <div className="avatar-group" aria-label="Group members">
      {users.map((user) => (
        <Avatar key={user.id} user={user} size="sm" />
      ))}
    </div>
  );
}
