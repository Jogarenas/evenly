"use client";
import type { User } from "@/types";
import type { ProjectTask } from "@/lib/projects/types";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
export type TaskDraft = Pick<
  ProjectTask,
  | "title"
  | "description"
  | "status"
  | "priority"
  | "ownerId"
  | "dueDate"
  | "effort"
>;
export function TaskEditorFields({
  value,
  onChange,
  members,
}: {
  value: TaskDraft;
  onChange: (value: TaskDraft) => void;
  members: User[];
}) {
  function patch(fields: Partial<TaskDraft>) {
    onChange({ ...value, ...fields });
  }
  return (
    <div className="form-stack">
      <label>
        Task title
        <Input
          required
          maxLength={200}
          value={value.title}
          onChange={(e) => patch({ title: e.target.value })}
        />
      </label>
      <label>
        Description
        <Textarea
          rows={3}
          maxLength={5000}
          value={value.description}
          onChange={(e) => patch({ description: e.target.value })}
        />
      </label>
      <div className="form-two-col">
        <label>
          Status
          <Select
            value={value.status}
            onChange={(e) =>
              patch({ status: e.target.value as TaskDraft["status"] })
            }
          >
            {["To Do", "In Progress", "In Review", "Done"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </Select>
        </label>
        <label>
          Owner
          <Select
            value={value.ownerId ?? ""}
            onChange={(e) => patch({ ownerId: e.target.value || null })}
          >
            <option value="">Unassigned</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </Select>
        </label>
        <label>
          Due date
          <Input
            type="date"
            value={value.dueDate ?? ""}
            onChange={(e) => patch({ dueDate: e.target.value || null })}
          />
        </label>
        <label>
          Estimated hours
          <Input
            type="number"
            min={0}
            max={168}
            step={0.5}
            value={value.effort ?? ""}
            onChange={(e) =>
              patch({
                effort: e.target.value === "" ? null : Number(e.target.value),
              })
            }
          />
        </label>
        <label>
          Priority
          <Select
            value={value.priority}
            onChange={(e) =>
              patch({ priority: e.target.value as TaskDraft["priority"] })
            }
          >
            {["Low", "Medium", "High"].map((p) => (
              <option key={p}>{p}</option>
            ))}
          </Select>
        </label>
      </div>
    </div>
  );
}
export function taskDraft(task?: ProjectTask): TaskDraft {
  return {
    title: task?.title ?? "",
    description: task?.description ?? "",
    status: task?.status ?? "To Do",
    priority: task?.priority ?? "Medium",
    ownerId: task?.ownerId ?? null,
    dueDate: task?.dueDate ?? null,
    effort: task?.effort ?? null,
  };
}
