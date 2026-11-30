import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GroupContext } from "@/lib/projects/types";
import type { AllocationState } from "./contracts";
const { context, rpc, generate, revalidate } = vi.hoisted(() => ({
  context: vi.fn(),
  rpc: vi.fn(),
  generate: vi.fn(),
  revalidate: vi.fn(),
}));
vi.mock("@/lib/projects/server", () => ({ requireGroupContext: context }));
vi.mock("@/lib/supabase/rpc", () => ({ callRpc: rpc }));
vi.mock("@/lib/ai/server", () => ({ generateStructured: generate }));
vi.mock("next/cache", () => ({ revalidatePath: revalidate }));
import {
  applyAllocation,
  generateAllocationSuggestions,
  saveAvailability,
} from "./server";
const userId = "5eed0000-0000-0000-0000-000000000001";
const groupId = "5eed0000-0000-0000-0000-00000000a001";
const taskId = "5eed0000-0000-0000-0000-00000000b001";
const fixture: AllocationState = {
  snapshotHash: "a".repeat(64),
  snapshot: {
    weekStart: "2026-11-23",
    weekEnd: "2026-11-29",
    timeZone: "America/New_York",
    members: [
      {
        id: userId,
        skills: ["Research"],
        availabilityHours: 8,
        skillsUpdatedAt: null,
      },
    ],
    tasks: [
      {
        id: taskId,
        title: "Research",
        description: "Review evidence",
        ownerId: null,
        status: "To Do",
        dueDate: "2026-11-27",
        effort: 3,
        updatedAt: "2026-11-23T00:00:00Z",
      },
    ],
  },
  run: null,
};
const group: GroupContext = {
  userId,
  group: {
    id: groupId,
    name: "Research",
    description: "",
    course: "CSC 375",
    deadline: "2026-12-08",
    color: "blue",
    icon: "code",
  },
  tasks: [],
  members: [],
};
beforeEach(() => {
  vi.clearAllMocks();
  context.mockResolvedValue(group);
  rpc.mockImplementation(async (name: string) =>
    name === "allocation_get_state"
      ? fixture
      : { taskId, ownerId: userId, updatedAt: "2026-11-29T00:00:00Z" },
  );
});
describe("allocation orchestration", () => {
  it("uses only the shared LLM entry point and persists a review draft, not owner changes", async () => {
    const suggestions = [
      { taskId, memberId: userId, reason: "skill_fit", skill: "Research" },
    ];
    generate.mockResolvedValue({
      data: { suggestions },
      cached: true,
      requestId: userId,
    });
    await generateAllocationSuggestions(groupId, userId);
    expect(generate).toHaveBeenCalledWith(
      expect.objectContaining({
        operation: "task-allocation",
        userId,
        groupId,
        input: expect.objectContaining({ snapshotHash: fixture.snapshotHash }),
      }),
    );
    expect(rpc).toHaveBeenCalledWith(
      "allocation_save_suggestions",
      expect.objectContaining({
        p_group_id: groupId,
        p_snapshot_hash: fixture.snapshotHash,
        p_suggestions: suggestions,
      }),
      expect.anything(),
    );
    expect(rpc.mock.calls.some(([name]) => name === "allocation_apply")).toBe(
      false,
    );
  });
  it("passes contextual validation into the wrapper so bad output cannot be cached", async () => {
    generate.mockResolvedValue({ data: { suggestions: [] }, cached: false });
    await generateAllocationSuggestions(groupId, userId);
    const request = generate.mock.calls[0][0];
    expect(
      request.schema.safeParse({
        suggestions: [
          {
            taskId: groupId,
            memberId: userId,
            reason: "capacity",
            skill: null,
          },
        ],
      }).success,
    ).toBe(false);
  });
  it("does not save hallucinated recommendations", async () => {
    generate.mockResolvedValue({
      data: {
        suggestions: [
          {
            taskId: groupId,
            memberId: userId,
            reason: "capacity",
            skill: null,
          },
        ],
      },
    });
    await expect(
      generateAllocationSuggestions(groupId, userId),
    ).rejects.toThrow(/current group/);
    expect(
      rpc.mock.calls.some(([name]) => name === "allocation_save_suggestions"),
    ).toBe(false);
  });
  it("never calls the model when group authorization fails", async () => {
    context.mockRejectedValue(new Error("Not a member"));
    await expect(
      generateAllocationSuggestions(groupId, userId),
    ).rejects.toThrow(/Not a member/);
    expect(generate).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });
  it("delegates actor-derived claim and transactional stale checks to the RPC", async () => {
    await applyAllocation(groupId, {
      requestId: userId,
      action: "claim",
      taskId,
      snapshotHash: fixture.snapshotHash,
      acknowledgeWarnings: true,
    });
    expect(rpc).toHaveBeenCalledWith(
      "allocation_apply",
      expect.objectContaining({
        p_owner_id: null,
        p_action: "claim",
        p_run_id: null,
        p_snapshot_hash: fixture.snapshotHash,
      }),
      expect.anything(),
    );
    expect(revalidate).toHaveBeenCalledWith(`/groups/${groupId}/board`);
    expect(revalidate).toHaveBeenCalledWith("/dashboard");
  });
  it("availability RPC has no impersonation target", async () => {
    await saveAvailability(groupId, {
      requestId: userId,
      availabilityHours: 0,
      skills: ["Research"],
    });
    expect(rpc).toHaveBeenCalledWith(
      "allocation_save_availability",
      {
        p_group_id: groupId,
        p_request_id: userId,
        p_skills: ["Research"],
        p_availability_hours: 0,
      },
      expect.anything(),
    );
  });
});
