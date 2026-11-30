import { createGenerator } from "@/lib/ai/engine";
import { describe, expect, it, vi } from "vitest";
import type { GroupContext } from "@/lib/projects/types";
import {
  assignmentPlanSchema,
  assignmentGenerationSchema,
  assignmentSourceSchema,
  validateAssignmentPlan,
  type AssignmentPlan,
} from "./schemas";
const memberId = "5eed0000-0000-0000-0000-000000000001";
const context: GroupContext = {
  userId: memberId,
  group: {
    id: "5eed0000-0000-0000-0000-00000000a001",
    name: "Campus Commons",
    description: "",
    course: "CSC 375",
    deadline: "2026-12-08",
    color: "blue",
    icon: "code",
  },
  members: [
    {
      id: memberId,
      name: "Alex",
      initials: "AM",
      email: "",
      color: "blue",
      skills: [],
      availability: 0,
      availabilityHours: null,
      skillsUpdatedAt: null,
    },
  ],
  tasks: [],
};
const source = assignmentSourceSchema.parse({
  title: "Final project",
  text: "Research campus events and build a tested prototype for a team presentation.",
  deadline: "2026-12-08",
  kind: "text",
  fileName: null,
});
function plan(): AssignmentPlan {
  return {
    tasks: [
      {
        draftId: "task-1",
        title: "Interview students",
        description: "Speak to five students.",
        ownerId: memberId,
        dueDate: "2026-12-03",
        effort: 4,
        priority: "High",
        milestoneId: "milestone-1",
      },
    ],
    milestones: [
      {
        draftId: "milestone-1",
        title: "Research review",
        description: "Share findings",
        date: "2026-12-04",
      },
    ],
    notes: "Review the recruitment plan.",
  };
}
describe("assignment draft validation", () => {
  it("supports actual non-RFC seed UUIDs and intentionally unassigned tasks", () => {
    const input = plan();
    input.tasks[0].ownerId = null;
    expect(
      validateAssignmentPlan(
        assignmentPlanSchema.parse(input),
        source,
        context,
      ),
    ).toEqual(input);
  });
  it("rejects owners outside the authorized group", () => {
    const input = plan();
    input.tasks[0].ownerId = "5eed0000-0000-0000-0000-000000000099";
    expect(() => validateAssignmentPlan(input, source, context)).toThrow(
      "this group",
    );
  });
  it("rejects dates beyond the assignment or project deadline", () => {
    const input = plan();
    input.tasks[0].dueDate = "2026-12-09";
    expect(() => validateAssignmentPlan(input, source, context)).toThrow(
      "assignment deadline",
    );
    expect(() =>
      validateAssignmentPlan(
        plan(),
        { ...source, deadline: "2026-12-09" },
        context,
      ),
    ).toThrow("project deadline");
    input.tasks[0].dueDate = null;
    input.milestones[0].date = "2026-12-10";
    expect(() => validateAssignmentPlan(input, source, context)).toThrow(
      "Milestones",
    );
  });
  it("rejects an orphan milestone reference and duplicate IDs", () => {
    const input = plan();
    input.milestones = [];
    expect(() => validateAssignmentPlan(input, source, context)).toThrow(
      "removed milestone",
    );
    const duplicate = plan();
    duplicate.tasks[0].draftId = "milestone-1";
    expect(() => validateAssignmentPlan(duplicate, source, context)).toThrow(
      "unique",
    );
  });
  it("requires a nonempty selection and real dates", () => {
    expect(() =>
      validateAssignmentPlan(
        { tasks: [], milestones: [], notes: "" },
        source,
        context,
      ),
    ).toThrow("at least one");
    expect(
      assignmentSourceSchema.safeParse({ ...source, deadline: "2026-02-30" })
        .success,
    ).toBe(false);
    expect(assignmentPlanSchema.safeParse({ tasks: [] }).success).toBe(false);
  });
  it("bounds source text and rejects unexpected output fields", () => {
    expect(
      assignmentSourceSchema.safeParse({ ...source, text: "x".repeat(60001) })
        .success,
    ).toBe(false);
    expect(
      assignmentPlanSchema.safeParse({ ...plan(), secret: "do not accept" })
        .success,
    ).toBe(false);
  });
});

describe("assignment semantic cache protection", () => {
  it("rejects invalid owners, dates, and milestone references before caching", async () => {
    const store = {
      consume: vi.fn(async () => ({ allowed: true, retryAfter: 0 })),
      read: vi.fn(async () => null),
      write: vi.fn(async () => {}),
    };
    const invalid = plan();
    invalid.tasks[0].ownerId = "5eed0000-0000-0000-0000-000000000099";
    const adapter = { generate: vi.fn(async () => invalid) };
    const generate = createGenerator(store, adapter, "test/model");
    const request = {
      operation: "assignment-intake" as const,
      userId: memberId,
      groupId: context.group.id,
      promptVersion: "v1",
      schemaVersion: "v1",
      input: source,
      system: "Test",
      schema: assignmentGenerationSchema(source, context),
    };
    await expect(generate(request)).rejects.toMatchObject({
      code: "INVALID_AI_OUTPUT",
    });
    expect(store.write).not.toHaveBeenCalled();
    invalid.tasks[0].ownerId = memberId;
    invalid.tasks[0].dueDate = "2026-12-09";
    await expect(generate(request)).rejects.toMatchObject({
      code: "INVALID_AI_OUTPUT",
    });
    invalid.tasks[0].dueDate = null;
    invalid.tasks[0].milestoneId = "missing";
    await expect(generate(request)).rejects.toMatchObject({
      code: "INVALID_AI_OUTPUT",
    });
    expect(store.write).not.toHaveBeenCalled();
    invalid.tasks[0].milestoneId = null;
    await expect(generate(request)).resolves.toMatchObject({
      data: invalid,
      cached: false,
    });
    expect(store.write).toHaveBeenCalledOnce();
  });
});
