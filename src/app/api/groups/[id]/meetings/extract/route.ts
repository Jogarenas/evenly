import { randomUUID } from "node:crypto";
import { generateStructured } from "@/lib/ai/server";
import {
  AppError,
  assertSameOrigin,
  errorResponse,
  readJson,
} from "@/lib/http/errors";
import { requireGroupContext } from "@/lib/projects/server";
import { extractMeetingSchema } from "@/lib/meetings/schemas";
import { getMeeting, storeActionDraft } from "@/lib/meetings/server";
import {
  MEETING_PROMPT_VERSION,
  MEETING_SYSTEM_PROMPT,
  meetingGenerationInput,
  prepareActionDrafts,
  meetingActionsSchemaFor,
} from "@/lib/meetings/extraction";
export const runtime = "nodejs";
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const { id } = await params;
    const context = await requireGroupContext(id);
    const input = extractMeetingSchema.parse(await readJson(request));
    const meeting = await getMeeting(id, input.meetingId);
    if (meeting.revision !== input.revision)
      throw new AppError(
        "CONFLICT",
        "These notes changed. Reload the meeting and review the latest version.",
        409,
      );
    if (!meeting.notes.trim())
      throw new AppError(
        "INVALID_INPUT",
        "Add meeting notes before finding action items.",
      );
    const generated = await generateStructured({
      operation: "meeting-action-items",
      userId: context.userId,
      groupId: id,
      promptVersion: MEETING_PROMPT_VERSION,
      schemaVersion: "1",
      input: meetingGenerationInput(meeting, context),
      system: MEETING_SYSTEM_PROMPT,
      schema: meetingActionsSchemaFor(meeting.notes),
    });
    const items = prepareActionDrafts(
      generated.data.items,
      meeting,
      context,
      randomUUID,
    );
    const draft = await storeActionDraft(
      id,
      meeting.id,
      meeting.revision,
      generated.requestId,
      items,
    );
    return Response.json({ draft, cached: generated.cached });
  } catch (error) {
    return errorResponse(error);
  }
}
