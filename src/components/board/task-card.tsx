import { CalendarDays, MessageCircle } from "lucide-react";
import type { Task } from "@/types";
import { getUser } from "@/mocks/data";
import { TaskDetails } from "./task-details";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/surfaces";
import { formatDate } from "@/lib/dates";
export function TaskCard({ task }: { task: Task }) {
  return (
    <TaskDetails
      task={task}
      className={`task-card task-${task.status.toLowerCase().replaceAll(" ", "-")}`}
    >
      <div className="task-card-top">
        <span>
          <CalendarDays size={13} />
          {formatDate(task.dueDate)}
        </span>
        <StatusBadge tone={task.priority === "High" ? "peach" : "neutral"}>
          {task.priority}
        </StatusBadge>
      </div>
      <h3>{task.title}</h3>
      <p>{task.description}</p>
      <div className="task-card-bottom">
        <Avatar user={getUser(task.ownerId)} size="sm" />
        <span className="task-status">{task.status}</span>
        <span>
          <MessageCircle size={14} />
          {task.comments}
        </span>
      </div>
    </TaskDetails>
  );
}
