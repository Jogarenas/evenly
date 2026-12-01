"use client";
import { useState } from "react";
import { Search, Plus, SlidersHorizontal } from "lucide-react";
import type { TaskStatus, User } from "@/types";
import type { ProjectTask } from "@/lib/projects/types";
import { KanbanColumn } from "./kanban-column";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { TaskComposer } from "./task-composer";
const statuses: TaskStatus[] = ["To Do", "In Progress", "In Review", "Done"];
export function Board({
  tasks,
  groupId,
  members,
}: {
  groupId: string;
  tasks: ProjectTask[];
  members: User[];
}) {
  const [query, setQuery] = useState("");
  const [owner, setOwner] = useState("all");
  const filtered = tasks.filter(
    (t) =>
      (owner === "all" || t.ownerId === owner) &&
      `${t.title} ${t.description}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <div className="board-toolbar">
        <div className="search-field">
          <Search size={17} />
          <Input
            aria-label="Search tasks"
            placeholder="Find a task…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="board-toolbar-right">
          <SlidersHorizontal size={16} />
          <Select
            aria-label="Filter tasks by owner"
            value={owner}
            onChange={(e) => setOwner(e.target.value)}
          >
            <option value="all">Everyone</option>
            {members.map((u) => (
              <option value={u.id} key={u.id}>
                {u.name}
              </option>
            ))}
          </Select>
          <TaskComposer groupId={groupId} members={members} size="sm">
            <Plus size={16} />
            Add task
          </TaskComposer>
        </div>
      </div>
      <div className="kanban-board">
        {statuses.map((status) => (
          <KanbanColumn
            key={status}
            status={status}
            groupId={groupId}
            members={members}
            tasks={filtered.filter((t) => t.status === status)}
          />
        ))}
      </div>
      <p className="board-hint">
        {filtered.length} of {tasks.length} tasks · Open a card to see the
        details or change its status.
      </p>
    </>
  );
}
