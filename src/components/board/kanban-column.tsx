import { Plus } from "lucide-react";
import type { User, TaskStatus } from "@/types";
import type { ProjectTask } from "@/lib/projects/types";
import { TaskCard } from "./task-card";
import { PreviewAction } from "@/components/ui/preview-action";
import { EmptyState } from "@/components/ui/surfaces";
export function KanbanColumn({
  status,
  tasks,
  members,
}: {
  status: TaskStatus;
  tasks: ProjectTask[];
  members: User[];
}) {
  return (
    <section className="kanban-column">
      <div className="kanban-heading">
        <h2>
          <span
            className={`status-dot dot-${status.toLowerCase().replaceAll(" ", "-")}`}
          />
          {status}
          <span className="column-count">{tasks.length}</span>
        </h2>
        <PreviewAction
          variant="ghost"
          size="icon"
          aria-label={`Add task to ${status}`}
        >
          <Plus size={16} />
        </PreviewAction>
      </div>
      <div className="kanban-tasks">
        {tasks.length ? (
          tasks.map((task) => (
            <TaskCard key={task.id} task={task} members={members} />
          ))
        ) : (
          <EmptyState
            title="Room for what’s next"
            description="Tasks in this stage will appear here."
          />
        )}
      </div>
      <PreviewAction variant="ghost" className="add-task">
        <Plus size={16} />
        Add task
      </PreviewAction>
    </section>
  );
}
