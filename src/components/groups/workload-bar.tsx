import type { User } from "@/types";
import { Avatar } from "@/components/ui/avatar";
import { ProgressBar } from "@/components/ui/surfaces";
export function WorkloadBar({ user, hours }: { user: User; hours: number }) {
  return (
    <div className="workload-row">
      <Avatar user={user} size="sm" />
      <div className="workload-detail">
        <div>
          <span>
            {user.name.split(" ")[0]}
            {user.id === "alex" && <small> (you)</small>}
          </span>
          <span>
            {hours}
            <small> / {user.availability} hrs</small>
          </span>
        </div>
        <ProgressBar
          value={(hours / user.availability) * 100}
          label={`${user.name}: ${hours} of ${user.availability} available hours`}
          tone={user.color}
        />
      </div>
    </div>
  );
}
