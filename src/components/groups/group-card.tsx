import Link from "next/link";
import { CalendarDays, Code2, Leaf, ChartNoAxesCombined } from "lucide-react";
import type { User } from "@/types";
import type { ProjectGroup } from "@/lib/projects/types";
import { AvatarGroup } from "@/components/ui/avatar";
import { ProgressBar } from "@/components/ui/surfaces";
import { formatDate } from "@/lib/dates";
export function GroupIcon({
  group,
}: {
  group: Pick<ProjectGroup, "icon" | "color">;
}) {
  const Icon = { leaf: Leaf, code: Code2, chart: ChartNoAxesCombined }[
    group.icon
  ];
  return (
    <span className={`group-icon tone-${group.color}`}>
      <Icon size={22} />
    </span>
  );
}
export function GroupCard({
  group,
  members,
  progress,
  compact = false,
}: {
  group: ProjectGroup;
  members: User[];
  progress: number;
  compact?: boolean;
}) {
  return (
    <Link
      href={`/groups/${group.id}`}
      className={`group-card ${compact ? "group-card-compact" : ""}`}
    >
      <div className="group-card-top">
        <GroupIcon group={group} />
        <span className="course-code">{group.course.split(" · ")[0]}</span>
      </div>
      <h3>{group.name}</h3>
      <p className="group-course">{group.course}</p>
      {!compact && <p className="group-description">{group.description}</p>}
      <div className="group-progress">
        <div>
          <span>Progress</span>
          <strong>{progress}%</strong>
        </div>
        <ProgressBar
          value={progress}
          label={`${group.name} progress`}
          tone={group.color}
        />
      </div>
      <div className="group-card-footer">
        <AvatarGroup users={members} />
        <span>
          <CalendarDays size={14} />
          {group.deadline ? formatDate(group.deadline) : "No deadline"}
        </span>
      </div>
    </Link>
  );
}
