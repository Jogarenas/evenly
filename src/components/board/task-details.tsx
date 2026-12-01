"use client";
import { CalendarDays, Clock3, MessageCircle, Check } from "lucide-react";
import type { User } from "@/types";
import type { ProjectTask } from "@/lib/projects/types";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/surfaces";
import { Textarea } from "@/components/ui/textarea";
import { PreviewAction } from "@/components/ui/preview-action";
import { formatDate } from "@/lib/dates";
export function TaskDetails({
  task,
  members = [],
  children,
  className,
}: {
  task: ProjectTask;
  members?: User[];
  children: React.ReactNode;
  className?: string;
}) {
  const owner = members.find((member) => member.id === task.ownerId);
  return (
    <Dialog>
      <DialogTrigger className={className}>{children}</DialogTrigger>
      <DialogContent className="task-detail-dialog">
        <div className="flex gap-2 mb-5">
          <StatusBadge>{task.status}</StatusBadge>
          <StatusBadge tone={task.priority === "High" ? "peach" : "neutral"}>
            {task.priority} priority
          </StatusBadge>
        </div>
        <DialogTitle className="dialog-title">{task.title}</DialogTitle>
        <DialogDescription className="dialog-description">
          {task.description}
        </DialogDescription>
        <dl className="task-detail-meta">
          <div>
            <dt>Assigned to</dt>
            <dd>
              {owner ? (
                <>
                  <Avatar user={owner} size="sm" />
                  {owner.name}
                </>
              ) : task.ownerId ? (
                "Former teammate"
              ) : (
                "Unassigned"
              )}
            </dd>
          </div>
          <div>
            <dt>Due date</dt>
            <dd>
              <CalendarDays size={17} />
              {task.dueDate
                ? formatDate(task.dueDate, {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })
                : "No due date"}
            </dd>
          </div>
          <div>
            <dt>Estimated effort</dt>
            <dd>
              <Clock3 size={17} />
              {task.effort === null ? "Not estimated" : `${task.effort} hours`}
            </dd>
          </div>
        </dl>
        <label className="field-label">
          <MessageCircle size={17} />
          Discussion · {task.comments}
          <Textarea placeholder="Add a note for your teammates…" rows={3} />
        </label>
        <div className="dialog-footer">
          <span className="form-hint">
            Task details · editing is coming soon
          </span>
          <PreviewAction size="sm">
            <Check size={15} />
            Save changes
          </PreviewAction>
        </div>
      </DialogContent>
    </Dialog>
  );
}
