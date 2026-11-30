import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  context,
  meeting,
  generated,
  groupId,
  itemId,
  draftId,
} from "../../../../../../tests/meetings-fixtures";
import { AppError } from "@/lib/http/errors";
const dependencies = vi.hoisted(() => ({
  requireContext: vi.fn(),
  generate: vi.fn(),
  list: vi.fn(),
  get: vi.fn(),
  save: vi.fn(),
  store: vi.fn(),
  confirm: vi.fn(),
}));
vi.mock("@/lib/projects/server", () => ({
  requireGroupContext: dependencies.requireContext,
}));
vi.mock("@/lib/ai/server", () => ({
  generateStructured: dependencies.generate,
}));
vi.mock("@/lib/meetings/server", () => ({
  listMeetings: dependencies.list,
  getMeeting: dependencies.get,
  saveMeeting: dependencies.save,
  storeActionDraft: dependencies.store,
  confirmActions: dependencies.confirm,
}));
import { GET, POST as save } from "./route";
import { POST as extract } from "./extract/route";
import { POST as confirm } from "./confirm/route";
const params = { params: Promise.resolve({ id: groupId }) };
const url = `http://localhost:3000/api/groups/${groupId}/meetings`;
function request(body: unknown, suffix = "", origin = "http://localhost:3000") {
  return new Request(url + suffix, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: origin },
    body: JSON.stringify(body),
  });
}
beforeEach(() => {
  vi.resetAllMocks();
  dependencies.requireContext.mockResolvedValue(structuredClone(context));
  dependencies.get.mockResolvedValue(structuredClone(meeting));
  dependencies.list.mockResolvedValue({ meetings: [meeting] });
  dependencies.save.mockResolvedValue(meeting);
  dependencies.generate.mockResolvedValue({
    data: { items: [generated] },
    cached: true,
    requestId: draftId,
  });
  dependencies.store.mockResolvedValue({
    id: draftId,
    meetingId: meeting.id,
    sourceRevision: 1,
    items: [],
    acceptedItemIds: [],
  });
  dependencies.confirm.mockResolvedValue({
    taskIds: [itemId],
    acceptedItemIds: [itemId],
  });
});
describe("meeting route authorization and validation", () => {
  it("loads the authorized group’s saved notes", async () => {
    expect((await GET(new Request(url), params)).status).toBe(200);
    expect(dependencies.list).toHaveBeenCalledWith(groupId);
  });
  it("rejects outsiders before reading notes or making a model call", async () => {
    dependencies.requireContext.mockRejectedValue(
      new AppError("NOT_FOUND", "Group not found.", 404),
    );
    expect(
      (
        await extract(
          request({ meetingId: meeting.id, revision: 1 }, "/extract"),
          params,
        )
      ).status,
    ).toBe(404);
    expect(dependencies.get).not.toHaveBeenCalled();
    expect(dependencies.generate).not.toHaveBeenCalled();
  });
  it("rejects cross-site writes before touching the database", async () => {
    const response = await save(
      request({}, "", "https://elsewhere.example"),
      params,
    );
    expect(response.status).toBe(403);
    expect(dependencies.requireContext).not.toHaveBeenCalled();
    expect(dependencies.save).not.toHaveBeenCalled();
  });
  it("rejects oversized notes before saving or generating", async () => {
    expect(
      (
        await save(
          request({
            requestId: itemId,
            meetingId: null,
            expectedRevision: null,
            title: "Team notes",
            date: meeting.date,
            notes: "x".repeat(30001),
          }),
          params,
        )
      ).status,
    ).toBe(400);
    expect(dependencies.save).not.toHaveBeenCalled();
    expect(dependencies.generate).not.toHaveBeenCalled();
  });
  it("rejects stale notes and empty sources without generation", async () => {
    expect(
      (await extract(request({ meetingId: meeting.id, revision: 2 }), params))
        .status,
    ).toBe(409);
    dependencies.get.mockResolvedValue({ ...meeting, notes: " " });
    expect(
      (await extract(request({ meetingId: meeting.id, revision: 1 }), params))
        .status,
    ).toBe(400);
    expect(dependencies.generate).not.toHaveBeenCalled();
  });
  it("persists validated suggestions without creating board tasks", async () => {
    const response = await extract(
      request({ meetingId: meeting.id, revision: 1 }),
      params,
    );
    expect(response.status).toBe(200);
    expect((await response.json()).cached).toBe(true);
    expect(dependencies.generate).toHaveBeenCalledWith(
      expect.objectContaining({
        operation: "meeting-action-items",
        userId: context.userId,
        groupId,
      }),
    );
    expect(dependencies.store).toHaveBeenCalledWith(
      groupId,
      meeting.id,
      1,
      draftId,
      expect.arrayContaining([
        expect.objectContaining({
          ownerResolution: "resolved",
          sourceEvidence: generated.sourceEvidence,
        }),
      ]),
    );
    expect(dependencies.confirm).not.toHaveBeenCalled();
  });
  it("does not persist drafts when evidence is invented", async () => {
    dependencies.generate.mockResolvedValue({
      data: { items: [{ ...generated, sourceEvidence: "A made-up action" }] },
      cached: false,
      requestId: draftId,
    });
    expect(
      (await extract(request({ meetingId: meeting.id, revision: 1 }), params))
        .status,
    ).toBe(502);
    expect(dependencies.store).not.toHaveBeenCalled();
  });
  it("propagates rate limiting without saving a new draft or mutating tasks", async () => {
    dependencies.generate.mockRejectedValue(
      new AppError("RATE_LIMITED", "Please wait.", 429, 60),
    );
    const response = await extract(
      request({ meetingId: meeting.id, revision: 1 }),
      params,
    );
    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("60");
    expect(dependencies.store).not.toHaveBeenCalled();
    expect(dependencies.confirm).not.toHaveBeenCalled();
  });
  it("only submits explicitly reviewed selected items to transactional confirmation", async () => {
    const input = {
      requestId: itemId,
      draftId,
      sourceRevision: 1,
      items: [
        {
          id: itemId,
          title: generated.title,
          description: generated.description,
          ownerId: null,
          dueDate: null,
          priority: "Medium",
          effort: null,
          keepUnassigned: true,
          duplicateAcknowledged: false,
          acknowledgedDuplicateIds: [],
        },
      ],
    };
    expect((await confirm(request(input, "/confirm"), params)).status).toBe(
      200,
    );
    expect(dependencies.confirm).toHaveBeenCalledWith(groupId, input);
    expect(dependencies.generate).not.toHaveBeenCalled();
  });
});
