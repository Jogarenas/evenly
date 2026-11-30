import { describe, it, expect } from "vitest";
import { mapTask, mapGroup, mapMember } from "./mapping";
import type { Database } from "@/types/database";
import { uuidSchema } from "./schemas";
type Tables = Database["public"]["Tables"];
describe("saved workspace mapping", () => {
  it("accepts Postgres UUIDs used by the local seed", () => {
    expect(
      uuidSchema.safeParse("5eed0000-0000-0000-0000-00000000a001").success,
    ).toBe(true);
    expect(uuidSchema.safeParse("campus-commons").success).toBe(false);
  });
  it("preserves unknown owner/date/effort instead of inventing defaults", () => {
    const row: Tables["tasks"]["Row"] = {
      id: "t",
      group_id: "g",
      title: "Research",
      description: null,
      status: "todo",
      priority: "medium",
      owner_id: null,
      due_date: null,
      effort_hours: null,
      effort_size: null,
      source: "ai",
      completed_at: null,
      created_by: null,
      created_at: "2026-11-29",
      updated_at: "2026-11-29",
    };
    const task = mapTask(row);
    expect(task).toMatchObject({
      ownerId: null,
      dueDate: null,
      effort: null,
      status: "To Do",
      description: "",
    });
  });
  it("preserves missing availability independently of legacy UI fields", () => {
    const user = mapMember({
      id: "5eed0000-0000-0000-0000-000000000001",
      display_name: "Alex",
      created_at: "",
      updated_at: "",
    });
    expect(user.availabilityHours).toBeNull();
    expect(user.skillsUpdatedAt).toBeNull();
  });
  it("uses safe design tokens for database group metadata", () => {
    const group = mapGroup({
      id: "g",
      name: "Project",
      description: null,
      course: null,
      due_date: null,
      color: "not-a-token",
      icon: "not-an-icon",
      created_by: "u",
      created_at: "",
      updated_at: "",
    });
    expect(group).toMatchObject({
      color: "blue",
      icon: "code",
      deadline: null,
    });
  });
});
