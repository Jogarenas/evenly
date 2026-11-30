"use client";
import Link from "next/link";
import { CircleHelp, Copy, CalendarDays, Check, Quote } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge } from "@/components/ui/surfaces";
import type { ProjectMember, ProjectTask } from "@/lib/projects/types";
import type { ActionDraftItem } from "@/lib/meetings/schemas";
import {
  findDuplicates,
  duplicateReviewComplete,
} from "@/lib/meetings/duplicates";
export interface EditableAction extends ActionDraftItem {
  selected: boolean;
  keepUnassigned: boolean;
  duplicateAcknowledged: boolean;
  acknowledgedDuplicateIds: string[];
  accepted: boolean;
}
export function ActionItemReview({
  item,
  groupId,
  members,
  tasks,
  disabled,
  onChange,
}: {
  item: EditableAction;
  groupId: string;
  members: ProjectMember[];
  tasks: ProjectTask[];
  disabled: boolean;
  onChange: (patch: Partial<EditableAction>) => void;
}) {
  const duplicates = findDuplicates(item.title, tasks);
  const unclear = !item.ownerId && !item.keepUnassigned;
  const readOnly = disabled || item.accepted;
  return (
    <article
      className={`action-item ${unclear || duplicates.length ? "action-item-warning" : ""}`}
    >
      <div className="flex items-start justify-between gap-3">
        <label className="check-label">
          <input
            type="checkbox"
            checked={item.selected}
            disabled={readOnly}
            onChange={(event) => onChange({ selected: event.target.checked })}
          />
          <strong>
            {item.accepted ? "Added to the board" : "Include this action"}
          </strong>
        </label>
        {item.accepted && (
          <StatusBadge tone="sage">
            <Check size={12} />
            Accepted
          </StatusBadge>
        )}
      </div>
      <div className="form-stack mt-4">
        <label>
          Task title
          <Input
            value={item.title}
            maxLength={200}
            disabled={readOnly}
            onChange={(event) =>
              onChange({
                title: event.target.value,
                duplicateAcknowledged: false,
                acknowledgedDuplicateIds: [],
              })
            }
          />
        </label>
        <label>
          Description
          <Textarea
            rows={2}
            value={item.description}
            maxLength={5000}
            disabled={readOnly}
            onChange={(event) => onChange({ description: event.target.value })}
          />
        </label>
      </div>
      <div className="my-3 flex flex-wrap gap-2">
        {unclear && (
          <StatusBadge tone="peach">
            <CircleHelp size={12} />
            Owner unclear
          </StatusBadge>
        )}
        {duplicates.length > 0 && !item.accepted && (
          <StatusBadge tone="peach">
            <Copy size={12} />
            Possible duplicate
          </StatusBadge>
        )}
        {item.keepUnassigned && (
          <StatusBadge tone="neutral">Unassigned by choice</StatusBadge>
        )}
      </div>
      <div className="action-item-fields">
        <label>
          Suggested owner
          <Select
            value={item.ownerId ?? ""}
            disabled={readOnly}
            onChange={(event) =>
              onChange({
                ownerId: event.target.value || null,
                keepUnassigned: false,
              })
            }
          >
            <option value="">Choose a teammate</option>
            {members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
          </Select>
        </label>
        <label>
          <span className="flex items-center gap-1">
            <CalendarDays size={12} />
            Due date
          </span>
          <Input
            type="date"
            value={item.dueDate ?? ""}
            disabled={readOnly}
            onChange={(event) =>
              onChange({ dueDate: event.target.value || null })
            }
          />
        </label>
        <label>
          Priority
          <Select
            value={item.priority}
            disabled={readOnly}
            onChange={(event) =>
              onChange({
                priority: event.target.value as EditableAction["priority"],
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
            min={0}
            max={168}
            step={0.5}
            value={item.effort ?? ""}
            disabled={readOnly}
            placeholder="Not estimated"
            onChange={(event) =>
              onChange({
                effort:
                  event.target.value === "" ? null : Number(event.target.value),
              })
            }
          />
        </label>
      </div>
      {!item.ownerId && !item.accepted && (
        <label className="check-label mt-4">
          <input
            type="checkbox"
            checked={item.keepUnassigned}
            disabled={readOnly}
            onChange={(event) =>
              onChange({ keepUnassigned: event.target.checked })
            }
          />
          <span className="text-xs leading-5">
            Keep this task unassigned. Our team will choose an owner later.
          </span>
        </label>
      )}
      {duplicates.length > 0 && !item.accepted && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/50 p-3">
          <p className="text-xs font-medium text-amber-950">
            Compare with existing work
          </p>
          <ul className="my-2 space-y-2 text-xs text-amber-950">
            {duplicates.map((match) => (
              <li key={match.taskId}>
                <Link
                  className="underline underline-offset-2"
                  href={`/groups/${groupId}/board`}
                >
                  {match.title}
                </Link>
                <span className="ml-2">
                  {match.status} ·{" "}
                  {match.matchType === "exact"
                    ? "Matching title"
                    : "Similar title"}
                </span>
              </li>
            ))}
          </ul>
          <label className="check-label">
            <input
              type="checkbox"
              checked={duplicateReviewComplete(
                item.duplicateAcknowledged,
                item.acknowledgedDuplicateIds,
                duplicates,
              )}
              disabled={readOnly}
              onChange={(event) =>
                onChange({
                  duplicateAcknowledged: event.target.checked,
                  acknowledgedDuplicateIds: event.target.checked
                    ? duplicates.map((match) => match.taskId)
                    : [],
                })
              }
            />
            <span className="text-xs leading-5">
              I reviewed these matches. This is a separate task and should still
              be added.
            </span>
          </label>
        </div>
      )}
      <details className="mt-4 text-xs text-slate-600">
        <summary className="inline-flex cursor-pointer items-center gap-1">
          <Quote size={13} />
          From your notes
        </summary>
        <blockquote className="mt-2 border-l-2 border-sky-200 pl-3 leading-6">
          {item.sourceEvidence}
        </blockquote>
      </details>
    </article>
  );
}
