import type { User } from "@/types";
import { Avatar } from "@/components/ui/avatar";
import { ProgressBar } from "@/components/ui/surfaces";
export function WorkloadBar({
  user,
  hours,
  capacity,
  currentUserId,
  unknownCount = 0,
}: {
  user: User;
  hours: number;
  capacity?: number | null;
  currentUserId?: string;
  unknownCount?: number;
}) {
  const available = capacity === undefined ? user.availability : capacity;
  return (
    <div className="workload-row">
      <Avatar user={user} size="sm" />
      <div className="workload-detail">
        <div>
          <span>
            {user.name.split(" ")[0]}
            {user.id === currentUserId && <small> (you)</small>}
          </span>
          <span>
            {hours}
            {unknownCount > 0 ? "+" : ""}
            <small>
              {available === null
                ? " hrs · availability unknown"
                : ` / ${available} hrs`}
            </small>
          </span>
        </div>
        <ProgressBar
          value={
            available && available > 0
              ? Math.round((hours / available) * 100)
              : 0
          }
          label={`${user.name}: ${hours} estimated hours; ${available === null ? "availability unknown" : `${available} available hours`}${unknownCount ? `; ${unknownCount} task estimates missing` : ""}`}
          tone={user.color}
        />
      </div>
    </div>
  );
}
