import Link from "next/link";
import { CalendarDays, Code2, Leaf, ChartNoAxesCombined } from "lucide-react";
import type { Group } from "@/types";
import { getCourse, getProgress, getUser } from "@/mocks/data";
import { AvatarGroup } from "@/components/ui/avatar";
import { ProgressBar } from "@/components/ui/surfaces";
import { formatDate } from "@/lib/dates";
export function GroupIcon({ group }: { group: Group }) {
  const Icon = { leaf: Leaf, code: Code2, chart: ChartNoAxesCombined }[
    group.icon
  ];
  return (
    <span className={`group-icon tone-${group.color}`}>
      <Icon size={22} strokeWidth={1.7} />
    </span>
  );
}
export function GroupCard({
  group,
  compact = false,
}: {
  group: Group;
  compact?: boolean;
}) {
  const course = getCourse(group);
  const progress = getProgress(group.id);
  return (
    <Link
      href={`/groups/${group.id}`}
      className={`group-card ${compact ? "group-card-compact" : ""}`}
    >
      <div className="group-card-top">
        <GroupIcon group={group} />
        <span className="course-code">{course.code}</span>
      </div>
      <h3>{group.name}</h3>
      <p className="group-course">{course.name}</p>
      {!compact && <p className="group-description">{group.description}</p>}
      <div className="group-progress">
        <div>
          <span>{compact ? "Progress" : "Project progress"}</span>
          <strong>{progress}%</strong>
        </div>
        <ProgressBar
          value={progress}
          label={`${group.name} progress`}
          tone={group.color}
        />
      </div>
      <div className="group-card-footer">
        <AvatarGroup users={group.memberIds.map(getUser)} />
        <span>
          <CalendarDays size={14} />
          {formatDate(group.deadline)}
        </span>
      </div>
    </Link>
  );
}
