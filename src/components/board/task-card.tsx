import { CalendarDays, MessageCircle } from "lucide-react";
import type { User } from "@/types";
import type { ProjectTask } from "@/lib/projects/types";

import { TaskDetails } from "./task-details";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/surfaces";
import { formatDate } from "@/lib/dates";
export function TaskCard({
  task,
  members,
}: {
  task: ProjectTask;
  members: User[];
}) {
  const owner = members.find((m) => m.id === task.ownerId);
  return (
    <TaskDetails
      members={members}
      task={task}
      className={`task-card task-${task.status.toLowerCase().replaceAll(" ", "-")}`}
    >
      <div className="task-card-top">
        <span>
          <CalendarDays size={13} />
          {task.dueDate ? formatDate(task.dueDate) : "No due date"}
        </span>
        <StatusBadge tone={task.priority === "High" ? "peach" : "neutral"}>
          {task.priority}
        </StatusBadge>
      </div>
      <h3>{task.title}</h3>
      <p>{task.description}</p>
      <div className="task-card-bottom">
        {owner ? (
          <Avatar user={owner} size="sm" />
        ) : (
          <span className="form-hint">
            {task.ownerId ? "Former teammate" : "Unassigned"}
          </span>
        )}
        <span className="task-status">{task.status}</span>
        <span>
          <MessageCircle size={14} />
          {task.comments}
        </span>
      </div>
    </TaskDetails>
  );
}
