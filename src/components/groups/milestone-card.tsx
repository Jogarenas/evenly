import { Check, Flag } from "lucide-react";
import { formatDate } from "@/lib/dates";
import type { Milestone } from "@/types";
export function MilestoneCard({
  milestone,
  groupName,
}: {
  milestone: Milestone;
  groupName?: string;
}) {
  return (
    <div className="milestone-row">
      <span
        className={`milestone-date ${milestone.complete ? "milestone-complete" : ""}`}
      >
        {milestone.complete ? (
          <Check size={20} />
        ) : (
          <>
            <small>{formatDate(milestone.date, { month: "short" })}</small>
            <strong>{formatDate(milestone.date, { day: "numeric" })}</strong>
          </>
        )}
      </span>
      <div>
        <h3>{milestone.title}</h3>
        <p>{groupName ?? milestone.description}</p>
      </div>
      <Flag className="milestone-flag" size={15} />
    </div>
  );
}
