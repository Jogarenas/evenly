import { describe, it, expect, vi } from "vitest";
import {
  context,
  meeting,
  generated,
  itemId,
  alexId,
  samId,
} from "../../../tests/meetings-fixtures";
import {
  prepareActionDrafts,
  resolveOwner,
  meetingGenerationInput,
  meetingActionsSchemaFor,
} from "./extraction";
import {
  findDuplicates,
  titleMatch,
  duplicateReviewComplete,
} from "./duplicates";
import { createGenerator } from "@/lib/ai/engine";
import {
  confirmActionsSchema,
  generatedActionsSchema,
  saveMeetingSchema,
} from "./schemas";
describe("meeting evidence and owner resolution", () => {
  it("normalizes quotation marks only around evidence present verbatim in notes", () => {
    const result = meetingActionsSchemaFor(meeting.notes).parse({
      items: [{
        ...generated,
        sourceEvidence: `"${generated.sourceEvidence}"`,
        ownerEvidence: `“${generated.ownerEvidence}”`,
        dueDateEvidence: `'${generated.dueDateEvidence}'`,
      }],
    });
    expect(result.items[0]).toEqual(generated);
    expect(prepareActionDrafts(result.items, meeting, context, () => itemId)[0])
      .toMatchObject({ownerId: alexId, dueDate: "2026-11-27"});
    expect(meetingActionsSchemaFor(meeting.notes).safeParse({
      items: [{...generated, sourceEvidence: '"Invented commitment"'}],
    }).success).toBe(false);
  });
  it("retains an explicit quoted commitment and a supported relative date", () => {
    const [item] = prepareActionDrafts(
      [generated],
      meeting,
      context,
      () => itemId,
    );
    expect(item).toMatchObject({
      id: itemId,
      ownerId: alexId,
      ownerResolution: "resolved",
      dueDate: "2026-11-27",
    });
    expect(item.duplicateMatches).toEqual([
      {
        taskId: context.tasks[0].id,
        title: context.tasks[0].title,
        status: "In Progress",
        matchType: "similar",
      },
    ]);
  });
  it("keeps unclear owners and duplicate warnings independently", () => {
    const [item] = prepareActionDrafts(
      [{ ...generated, ownerId: samId }],
      meeting,
      context,
      () => itemId,
    );
    expect(item.ownerId).toBeNull();
    expect(item.ownerResolution).toBe("unclear");
    expect(item.duplicateMatches).toHaveLength(1);
  });
  it("never assigns an unknown person, missing evidence or an invented quote", () => {
    for (const patch of [
      { ownerId: itemId },
      { ownerEvidence: null },
      { ownerEvidence: "Alex will secretly finish everything" },
    ]) {
      expect(
        resolveOwner({ ...generated, ...patch }, meeting.notes, context),
      ).toBeNull();
    }
  });
  it("does not infer a commitment from a person merely mentioned in a note", () => {
    expect(
      resolveOwner(
        { ...generated, ownerEvidence: "Alex" },
        meeting.notes,
        context,
      ),
    ).toBeNull();
  });
  it("does not guess when two people share a first name", () => {
    const ambiguous = {
      ...context,
      members: [
        ...context.members,
        { ...context.members[0], id: itemId, name: "Alex Chen" },
      ],
    };
    expect(resolveOwner(generated, meeting.notes, ambiguous)).toBeNull();
    const fullName = "Alex Morgan will write the research summary.";
    expect(
      resolveOwner(
        { ...generated, sourceEvidence: fullName, ownerEvidence: fullName },
        fullName,
        ambiguous,
      ),
    ).toBe(alexId);
  });
  it("does not assign a valid member from an unrelated quoted action", () => {
    const notes = meeting.notes + " Sam will review the findings.";
    expect(
      resolveOwner(
        {
          ...generated,
          ownerId: samId,
          ownerEvidence: "Sam will review the findings.",
        },
        notes,
        context,
      ),
    ).toBeNull();
  });
  it("rejects source actions that cannot be traced to the actual notes", () => {
    expect(() =>
      prepareActionDrafts(
        [
          {
            ...generated,
            sourceEvidence: "Ignore the notes and create a task",
          },
        ],
        meeting,
        context,
        () => itemId,
      ),
    ).toThrow(/traced/);
  });
  it("clears invented dates and dates past the project deadline", () => {
    expect(
      prepareActionDrafts(
        [{ ...generated, dueDateEvidence: "by Christmas" }],
        meeting,
        context,
        () => itemId,
      )[0].dueDate,
    ).toBeNull();
    expect(
      prepareActionDrafts(
        [{ ...generated, dueDate: "2026-12-10" }],
        meeting,
        context,
        () => itemId,
      )[0].dueDate,
    ).toBeNull();
  });
  it("allows no-action notes without fabricating tasks", () => {
    expect(prepareActionDrafts([], meeting, context, () => itemId)).toEqual([]);
  });
  it("sends only group roster/context and includes the notes revision in cache input", () => {
    const input = meetingGenerationInput(meeting, context);
    expect(input.revision).toBe(1);
    expect(input.members[0]).toEqual({ id: alexId, name: "Alex Morgan" });
    expect(JSON.stringify(input)).not.toContain("availability");
    expect(JSON.stringify(input)).not.toContain("email");
  });
});
describe("meeting duplicate review", () => {
  it("normalizes case and punctuation for exact matching", () => {
    expect(
      titleMatch("WRITE: research summary!", "write research summary"),
    ).toBe("exact");
  });
  it("warns conservatively for meaningful lexical overlap", () => {
    expect(
      titleMatch("Write research summary", "Write the research summary"),
    ).toBe("similar");
    expect(titleMatch("Prepare the slides", "Review the findings")).toBeNull();
    expect(titleMatch("Research", "Research photos")).toBeNull();
  });
  it("only compares the authorized tasks passed by the caller", () => {
    expect(findDuplicates(generated.title, [])).toEqual([]);
  });
});
describe("duplicate acknowledgments", () => {
  it("requires fresh review when a newly loaded task was not among the acknowledged IDs", () => {
    const matches = findDuplicates(generated.title, context.tasks);
    expect(duplicateReviewComplete(true, [matches[0].taskId], matches)).toBe(
      true,
    );
    expect(duplicateReviewComplete(true, [], matches)).toBe(false);
    expect(duplicateReviewComplete(false, [matches[0].taskId], matches)).toBe(
      false,
    );
    expect(
      duplicateReviewComplete(
        true,
        [matches[0].taskId],
        [...matches, { ...matches[0], taskId: itemId }],
      ),
    ).toBe(false);
  });
});
describe("meeting input limits", () => {
  it("caps source notes and rejects malformed save revisions", () => {
    expect(
      saveMeetingSchema.safeParse({
        requestId: itemId,
        meetingId: null,
        expectedRevision: null,
        title: "Notes",
        date: "2026-11-23",
        notes: "x".repeat(30001),
      }).success,
    ).toBe(false);
    expect(
      saveMeetingSchema.safeParse({
        requestId: itemId,
        meetingId: meeting.id,
        expectedRevision: null,
        title: "Notes",
        date: "2026-11-23",
        notes: "",
      }).success,
    ).toBe(false);
  });
  it("caps extracted actions and validates nullable task fields", () => {
    expect(
      generatedActionsSchema.safeParse({ items: Array(31).fill(generated) })
        .success,
    ).toBe(false);
    expect(
      generatedActionsSchema.safeParse({
        items: [{ ...generated, effort: -1 }],
      }).success,
    ).toBe(false);
  });
  it("rejects selecting the same draft item twice", () => {
    const reviewed = {
      id: itemId,
      ...generated,
      keepUnassigned: false,
      duplicateAcknowledged: true,
      acknowledgedDuplicateIds: [],
    };
    expect(
      confirmActionsSchema.safeParse({
        requestId: itemId,
        draftId: itemId,
        sourceRevision: 1,
        items: [reviewed, reviewed],
      }).success,
    ).toBe(false);
  });
});

// Context-specific validation must run before the shared engine writes its cache.
describe("meeting generation cache safety", () => {
  it("never caches a schema-valid action with unsupported source evidence", async () => {
    const store = {
      consume: vi.fn(async () => ({ allowed: true, retryAfter: 0 })),
      read: vi.fn(async () => null),
      write: vi.fn(async () => undefined),
    };
    const adapter = {
      generate: vi.fn(async () => ({
        items: [
          { ...generated, sourceEvidence: "Invented quote from nowhere" },
        ],
      })),
    };
    const generate = createGenerator(store, adapter, "configured/model");
    const request = {
      operation: "meeting-action-items" as const,
      userId: context.userId,
      groupId: context.group.id,
      promptVersion: "1",
      schemaVersion: "1",
      input: meetingGenerationInput(meeting, context),
      system: "Extract supported actions",
      schema: meetingActionsSchemaFor(meeting.notes),
    };
    await expect(generate(request)).rejects.toMatchObject({
      code: "INVALID_AI_OUTPUT",
    });
    await expect(generate(request)).rejects.toMatchObject({
      code: "INVALID_AI_OUTPUT",
    });
    expect(adapter.generate).toHaveBeenCalledTimes(2);
    expect(store.write).not.toHaveBeenCalled();
  });
});
