import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("@/lib/ai/server", () => ({ generateStructured: vi.fn() }));
vi.mock("@/lib/projects/server", () => ({ requireGroupContext: vi.fn() }));
vi.mock("@/lib/supabase/rpc", () => ({ callRpc: vi.fn() }));
vi.mock("./pdf", () => ({ extractAssignmentPdf: vi.fn() }));
import { generateStructured } from "@/lib/ai/server";
import { requireGroupContext } from "@/lib/projects/server";
import { callRpc } from "@/lib/supabase/rpc";
import { AppError } from "@/lib/http/errors";
import { generateAssignmentDraft, confirmAssignment } from "./server";
import type { GroupContext } from "@/lib/projects/types";
import type { AssignmentDraft } from "./schemas";
const uid = "5eed0000-0000-0000-0000-000000000001";
const groupId = "5eed0000-0000-0000-0000-00000000a001";
const context: GroupContext = {
  userId: uid,
  group: {
    id: groupId,
    name: "Campus Commons",
    description: "",
    course: "CSC",
    deadline: "2026-12-08",
    color: "blue",
    icon: "code",
  },
  members: [
    {
      id: uid,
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
const draft: AssignmentDraft = {
  id: "5eed0000-0000-0000-0000-00000000b001",
  sourceRevision: "a".repeat(64),
  source: {
    title: "Campus research",
    text: "Research campus events and present your findings to classmates next week.",
    kind: "text",
    fileName: null,
    deadline: "2026-12-08",
  },
  plan: {
    tasks: [
      {
        draftId: "t1",
        title: "Interview students",
        description: "Five students",
        priority: "Medium",
        effort: 4,
        ownerId: uid,
        dueDate: null,
        milestoneId: null,
      },
    ],
    milestones: [],
    notes: "Review estimates.",
  },
  createdAt: "2026-11-29T12:00:00Z",
  confirmedAssignmentId: null,
};
function form() {
  const f = new FormData();
  for (const [key, value] of Object.entries(draft.source))
    if (typeof value === "string") f.set(key, value);
  return f;
}
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireGroupContext).mockResolvedValue(context);
});
describe("assignment generation orchestration", () => {
  it("uses authorized context and the central wrapper, then saves only a draft", async () => {
    vi.mocked(generateStructured).mockResolvedValue({
      data: draft.plan,
      requestId: "generation-1",
      cached: true,
    });
    vi.mocked(callRpc).mockResolvedValue(draft);
    const result = await generateAssignmentDraft(groupId, form());
    expect(result.cached).toBe(true);
    expect(generateStructured).toHaveBeenCalledWith(
      expect.objectContaining({
        operation: "assignment-intake",
        userId: uid,
        groupId,
        promptVersion: "assignment-intake-v1",
        schemaVersion: "assignment-plan-v1",
      }),
    );
    expect(callRpc).toHaveBeenCalledTimes(1);
    expect(callRpc).toHaveBeenCalledWith(
      "assignment_store_draft",
      expect.objectContaining({ p_group_id: groupId, p_source: draft.source }),
      expect.anything(),
    );
  });
  it("rejects unauthorized generation before model or persistence calls", async () => {
    vi.mocked(requireGroupContext).mockRejectedValue(
      new AppError("NOT_FOUND", "Group not found.", 404),
    );
    await expect(
      generateAssignmentDraft(groupId, form()),
    ).rejects.toMatchObject({ status: 404 });
    expect(generateStructured).not.toHaveBeenCalled();
    expect(callRpc).not.toHaveBeenCalled();
  });
  it("rejects an invalid source and invalid model ownership without saving a draft", async () => {
    const short = form();
    short.set("text", "too short");
    await expect(generateAssignmentDraft(groupId, short)).rejects.toThrow();
    expect(generateStructured).not.toHaveBeenCalled();
    vi.mocked(generateStructured).mockResolvedValue({
      data: {
        ...draft.plan,
        tasks: [
          {
            ...draft.plan.tasks[0],
            ownerId: "5eed0000-0000-0000-0000-000000000099",
          },
        ],
      },
      requestId: "gen",
      cached: false,
    });
    await expect(generateAssignmentDraft(groupId, form())).rejects.toThrow(
      "this group",
    );
    expect(callRpc).not.toHaveBeenCalled();
  });
  it("preserves shared provider/rate-limit errors without creating a board item", async () => {
    vi.mocked(generateStructured).mockRejectedValue(
      new AppError("RATE_LIMITED", "Please wait.", 429, 60),
    );
    await expect(
      generateAssignmentDraft(groupId, form()),
    ).rejects.toMatchObject({ code: "RATE_LIMITED", retryAfter: 60 });
    expect(callRpc).not.toHaveBeenCalled();
  });
});
describe("assignment confirmation", () => {
  const review = {
    draftId: draft.id,
    sourceRevision: draft.sourceRevision,
    requestId: "5eed0000-0000-0000-0000-00000000c001",
    plan: draft.plan,
  };
  it("forwards reviewed edits and stable request key to the atomic RPC", async () => {
    const saved = {
      assignmentId: "5eed0000-0000-0000-0000-00000000d001",
      taskIds: [],
      milestoneIds: [],
    };
    vi.mocked(callRpc)
      .mockResolvedValueOnce(draft)
      .mockResolvedValueOnce(saved);
    const edited = {
      ...review,
      plan: {
        ...draft.plan,
        tasks: [
          {
            ...draft.plan.tasks[0],
            title: "Edited by the group",
            ownerId: null,
          },
        ],
      },
    };
    await expect(confirmAssignment(groupId, edited)).resolves.toEqual(saved);
    expect(callRpc).toHaveBeenLastCalledWith(
      "assignment_confirm",
      expect.objectContaining({
        p_request_id: review.requestId,
        p_plan: edited.plan,
      }),
      expect.anything(),
    );
  });
  it("allows SQL receipt replay after roster/deadline changes", async () => {
    vi.mocked(requireGroupContext).mockResolvedValue({
      ...context,
      members: [],
      group: { ...context.group, deadline: "2026-12-01" },
    });
    const saved = {
      assignmentId: "5eed0000-0000-0000-0000-00000000d001",
      taskIds: [],
      milestoneIds: [],
    };
    vi.mocked(callRpc)
      .mockResolvedValueOnce({
        ...draft,
        confirmedAssignmentId: saved.assignmentId,
      })
      .mockResolvedValueOnce(saved);
    await expect(confirmAssignment(groupId, review)).resolves.toEqual(saved);
    expect(callRpc).toHaveBeenLastCalledWith(
      "assignment_confirm",
      expect.anything(),
      expect.anything(),
    );
  });
  it("rejects mismatched source revision before writes", async () => {
    vi.mocked(callRpc).mockResolvedValueOnce(draft);
    await expect(
      confirmAssignment(groupId, { ...review, sourceRevision: "b".repeat(64) }),
    ).rejects.toMatchObject({ status: 409 });
    expect(callRpc).toHaveBeenCalledTimes(1);
  });
});
