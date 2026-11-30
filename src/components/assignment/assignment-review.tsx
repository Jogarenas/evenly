"use client";
import { Plus, Trash2, Flag, ListTodo } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { GlassCard } from "@/components/ui/surfaces";
import type { ProjectMember } from "@/lib/projects/types";
import type { AssignmentPlan } from "@/lib/assignment/schemas";
interface Props {
  plan: AssignmentPlan;
  members: ProjectMember[];
  deadline: string;
  selected: string[];
  disabled: boolean;
  onChange(plan: AssignmentPlan): void;
  onSelect(id: string, included: boolean): void;
  onAdd(id: string): void;
}
export function AssignmentReview({
  plan,
  members,
  deadline,
  selected,
  disabled,
  onChange,
  onSelect,
  onAdd,
}: Props) {
  function updateTask(
    index: number,
    patch: Partial<AssignmentPlan["tasks"][number]>,
  ) {
    onChange({
      ...plan,
      tasks: plan.tasks.map((task, i) =>
        i === index ? { ...task, ...patch } : task,
      ),
    });
  }
  function updateMilestone(
    index: number,
    patch: Partial<AssignmentPlan["milestones"][number]>,
  ) {
    onChange({
      ...plan,
      milestones: plan.milestones.map((m, i) =>
        i === index ? { ...m, ...patch } : m,
      ),
    });
  }
  return (
    <fieldset
      disabled={disabled}
      className="min-w-0 border-0 p-0 feature-stack"
    >
      <GlassCard>
        <div className="card-heading">
          <h2>
            <ListTodo size={18} />
            Task drafts
          </h2>
          <span className="count-label">{plan.tasks.length}</span>
        </div>
        <p className="section-description">
          Choose what belongs on your board. You can edit every detail before
          confirming.
        </p>
        <div className="suggestion-list">
          {plan.tasks.map((task, i) => (
            <article className="suggestion-card" key={task.draftId}>
              <div className="mb-3">
                <label className="check-label">
                  <input
                    type="checkbox"
                    checked={selected.includes(task.draftId)}
                    onChange={(e) => onSelect(task.draftId, e.target.checked)}
                  />
                  <strong>Include task {i + 1}</strong>
                </label>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove task ${i + 1}`}
                  onClick={() =>
                    onChange({
                      ...plan,
                      tasks: plan.tasks.filter(
                        (t) => t.draftId !== task.draftId,
                      ),
                    })
                  }
                >
                  <Trash2 size={15} />
                </Button>
              </div>
              <div className="form-stack">
                <label>
                  Task title
                  <Input
                    value={task.title}
                    maxLength={200}
                    onChange={(e) => updateTask(i, { title: e.target.value })}
                  />
                </label>
                <label>
                  Description
                  <Textarea
                    rows={3}
                    value={task.description}
                    maxLength={5000}
                    onChange={(e) =>
                      updateTask(i, { description: e.target.value })
                    }
                  />
                </label>
                <div className="form-two-col">
                  <label>
                    Owner
                    <Select
                      value={task.ownerId ?? ""}
                      onChange={(e) =>
                        updateTask(i, { ownerId: e.target.value || null })
                      }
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
                      max={deadline}
                      value={task.dueDate ?? ""}
                      onChange={(e) =>
                        updateTask(i, { dueDate: e.target.value || null })
                      }
                    />
                  </label>
                </div>
                <div className="form-two-col">
                  <label>
                    Priority
                    <Select
                      value={task.priority}
                      onChange={(e) =>
                        updateTask(i, {
                          priority: e.target.value as "High" | "Medium" | "Low",
                        })
                      }
                    >
                      <option>High</option>
                      <option>Medium</option>
                      <option>Low</option>
                    </Select>
                  </label>
                  <label>
                    Estimated hours
                    <Input
                      type="number"
                      min="0"
                      max="168"
                      step="0.5"
                      value={task.effort ?? ""}
                      onChange={(e) =>
                        updateTask(i, {
                          effort:
                            e.target.value === ""
                              ? null
                              : Number(e.target.value),
                        })
                      }
                    />
                  </label>
                </div>
                <label>
                  Milestone
                  <Select
                    value={task.milestoneId ?? ""}
                    onChange={(e) =>
                      updateTask(i, { milestoneId: e.target.value || null })
                    }
                  >
                    <option value="">No milestone</option>
                    {plan.milestones
                      .filter((m) => selected.includes(m.draftId))
                      .map((m) => (
                        <option key={m.draftId} value={m.draftId}>
                          {m.title || "Untitled milestone"}
                        </option>
                      ))}
                  </Select>
                </label>
              </div>
            </article>
          ))}
        </div>
        <Button
          className="mt-4"
          variant="outline"
          size="sm"
          disabled={plan.tasks.length >= 30}
          onClick={() => {
            const id = crypto.randomUUID();
            onChange({
              ...plan,
              tasks: [
                ...plan.tasks,
                {
                  draftId: id,
                  title: "",
                  description: "",
                  ownerId: null,
                  dueDate: null,
                  priority: "Medium",
                  effort: null,
                  milestoneId: null,
                },
              ],
            });
            onAdd(id);
          }}
        >
          <Plus size={15} />
          Add task
        </Button>
      </GlassCard>
      <GlassCard>
        <div className="card-heading">
          <h2>
            <Flag size={18} />
            Milestone drafts
          </h2>
          <span className="count-label">{plan.milestones.length}</span>
        </div>
        <div className="suggestion-list">
          {plan.milestones.map((milestone, i) => (
            <article key={milestone.draftId} className="suggestion-card">
              <div className="mb-3">
                <label className="check-label">
                  <input
                    type="checkbox"
                    checked={selected.includes(milestone.draftId)}
                    onChange={(e) =>
                      onSelect(milestone.draftId, e.target.checked)
                    }
                  />
                  <strong>Include milestone {i + 1}</strong>
                </label>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove milestone ${i + 1}`}
                  onClick={() =>
                    onChange({
                      ...plan,
                      milestones: plan.milestones.filter(
                        (m) => m.draftId !== milestone.draftId,
                      ),
                      tasks: plan.tasks.map((t) =>
                        t.milestoneId === milestone.draftId
                          ? { ...t, milestoneId: null }
                          : t,
                      ),
                    })
                  }
                >
                  <Trash2 size={15} />
                </Button>
              </div>
              <div className="form-stack">
                <label>
                  Milestone title
                  <Input
                    maxLength={200}
                    value={milestone.title}
                    onChange={(e) =>
                      updateMilestone(i, { title: e.target.value })
                    }
                  />
                </label>
                <label>
                  Description
                  <Textarea
                    rows={2}
                    maxLength={5000}
                    value={milestone.description}
                    onChange={(e) =>
                      updateMilestone(i, { description: e.target.value })
                    }
                  />
                </label>
                <label>
                  Milestone date
                  <Input
                    type="date"
                    max={deadline}
                    value={milestone.date}
                    onChange={(e) =>
                      updateMilestone(i, { date: e.target.value })
                    }
                  />
                </label>
              </div>
            </article>
          ))}
        </div>
        <Button
          className="mt-4"
          variant="outline"
          size="sm"
          disabled={plan.milestones.length >= 12}
          onClick={() => {
            const id = crypto.randomUUID();
            onChange({
              ...plan,
              milestones: [
                ...plan.milestones,
                { draftId: id, title: "", description: "", date: deadline },
              ],
            });
            onAdd(id);
          }}
        >
          <Plus size={15} />
          Add milestone
        </Button>
      </GlassCard>
    </fieldset>
  );
}
