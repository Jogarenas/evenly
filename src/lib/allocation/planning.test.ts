import { describe, expect, it } from "vitest";
import { applyInputSchema, availabilityInputSchema } from "./contracts";
import type { AllocationSnapshot, AllocationTask } from "./contracts";
import {
  assignmentProjection,
  isEligible,
  memberWorkload,
  recommendationExplanation,
  validateRecommendations,
} from "./planning";
const member = "5eed0000-0000-0000-0000-000000000001";
const other = "5eed0000-0000-0000-0000-000000000002";
const taskId = "5eed0000-0000-0000-0000-00000000b001";
function task(values: Partial<AllocationTask> = {}): AllocationTask {
  return {
    id: taskId,
    title: "Research summary",
    description: "",
    status: "To Do",
    ownerId: null,
    dueDate: "2026-11-29",
    effort: 3,
    updatedAt: "2026-11-29T12:00:00Z",
    ...values,
  };
}
function snapshot(tasks: AllocationTask[] = []): AllocationSnapshot {
  return {
    weekStart: "2026-11-23",
    weekEnd: "2026-11-29",
    timeZone: "America/New_York",
    members: [
      {
        id: member,
        skills: ["Research"],
        availabilityHours: 8,
        skillsUpdatedAt: null,
      },
    ],
    tasks,
  };
}
describe("allocation planning", () => {
  it("only recommends owners for unassigned unfinished tasks", () => {
    expect(isEligible(task())).toBe(true);
    expect(isEligible(task({ status: "In Progress" }))).toBe(true);
    expect(isEligible(task({ ownerId: member }))).toBe(false);
    expect(isEligible(task({ status: "Done" }))).toBe(false);
  });
  it("counts overdue and this-week estimates while preserving missing/later work", () => {
    const state = snapshot([
      task({ ownerId: member, effort: 2, dueDate: "2026-11-20" }),
      task({ ownerId: member, effort: null }),
      task({ ownerId: member, effort: 6, dueDate: "2026-11-30" }),
      task({ ownerId: member, effort: null, dueDate: null }),
      task({ ownerId: member, effort: 10, status: "Done" }),
    ]);
    expect(memberWorkload(member, state)).toEqual({
      hours: 2,
      unknownEstimates: 1,
      outsideWindow: 1,
      unscheduled: 1,
    });
  });
  it("does not double-count the task being reassigned", () => {
    const selected = task({ ownerId: member, effort: 6 });
    const state = snapshot([selected]);
    expect(
      assignmentProjection(selected, state.members[0], state).projectedHours,
    ).toBe(6);
  });
  it("marks unknown effort and capacity without inventing zero-hour certainty", () => {
    const state = snapshot();
    state.members[0].availabilityHours = null;
    const projected = assignmentProjection(
      task({ effort: null }),
      state.members[0],
      state,
    );
    expect(projected.increment).toBeNull();
    expect(projected.warnings).toHaveLength(2);
    expect(projected.warnings.join(" ")).toMatch(
      /hasn’t shared.*no effort estimate/,
    );
  });
  it("warns for zero capacity and overload, without dividing by zero", () => {
    const state = snapshot();
    state.members[0].availabilityHours = 0;
    expect(
      assignmentProjection(task(), state.members[0], state).warnings[0],
    ).toMatch(/no availability/);
    state.members[0].availabilityHours = 2;
    expect(
      assignmentProjection(task(), state.members[0], state).warnings[0],
    ).toMatch(/exceed/);
  });
  it("keeps later and unscheduled task effort out of this week's projection", () => {
    const state = snapshot();
    expect(
      assignmentProjection(
        task({ dueDate: "2026-12-01" }),
        state.members[0],
        state,
      ).projectedHours,
    ).toBe(0);
    expect(
      assignmentProjection(task({ dueDate: null }), state.members[0], state)
        .projectedHours,
    ).toBe(0);
  });
  it("rejects made-up IDs, duplicate recommendations, and fabricated skill claims", () => {
    const state = snapshot([task()]);
    const recommendation = {
      taskId,
      memberId: member,
      reason: "skill_fit" as const,
      skill: "Research",
    };
    expect(validateRecommendations([recommendation], state)).toEqual([
      recommendation,
    ]);
    expect(() =>
      validateRecommendations([{ ...recommendation, memberId: other }], state),
    ).toThrow(/current group/);
    expect(() =>
      validateRecommendations([recommendation, recommendation], state),
    ).toThrow(/current group/);
    expect(() =>
      validateRecommendations(
        [{ ...recommendation, skill: "Machine learning" }],
        state,
      ),
    ).toThrow(/unsupported skill/);
    expect(() =>
      validateRecommendations(
        [{ ...recommendation, reason: "capacity", skill: "Research" }],
        state,
      ),
    ).toThrow(/unsupported skill/);
    expect(
      recommendationExplanation(recommendation, state.members[0]),
    ).toContain("listed strengths");
  });
  it("rejects capacity explanations without a known estimate and positive capacity", () => {
    const recommendation = {
      taskId,
      memberId: member,
      reason: "capacity" as const,
      skill: null,
    };
    const state = snapshot([task()]);
    expect(validateRecommendations([recommendation], state)).toEqual([
      recommendation,
    ]);
    expect(
      recommendationExplanation(recommendation, state.members[0]),
    ).toContain("8 hours");
    state.members[0].availabilityHours = null;
    expect(() => validateRecommendations([recommendation], state)).toThrow(
      /claimed capacity/,
    );
    state.members[0].availabilityHours = 0;
    expect(() => validateRecommendations([recommendation], state)).toThrow(
      /claimed capacity/,
    );
    state.members[0].availabilityHours = 8;
    state.tasks[0].effort = null;
    expect(() => validateRecommendations([recommendation], state)).toThrow(
      /claimed capacity/,
    );
    expect(
      validateRecommendations(
        [{ ...recommendation, reason: "shared_load" }],
        state,
      ),
    ).toHaveLength(1);
  });
  it("accepts seed UUIDs, bounds capacity, and prevents choosing another actor for claim", () => {
    expect(
      availabilityInputSchema.parse({
        requestId: member,
        availabilityHours: null,
        skills: ["Research", "Research"],
      }).skills,
    ).toEqual(["Research"]);
    expect(
      availabilityInputSchema.safeParse({
        requestId: member,
        availabilityHours: 169,
        skills: [],
      }).success,
    ).toBe(false);
    expect(
      applyInputSchema.safeParse({
        requestId: member,
        action: "claim",
        taskId,
        ownerId: other,
        snapshotHash: "a".repeat(64),
        acknowledgeWarnings: false,
      }).success,
    ).toBe(false);
  });
});
