import "server-only";
import { z } from "zod";
import { callRpc } from "@/lib/supabase/rpc";
import {
  actionDraftSchema,
  meetingSchema,
  meetingListSchema,
  saveMeetingSchema,
  confirmActionsSchema,
  confirmResultSchema,
  type ActionDraftItem,
} from "./schemas";
export function listMeetings(groupId: string) {
  return callRpc("meeting_list", { p_group_id: groupId }, meetingListSchema);
}
export function getMeeting(groupId: string, meetingId: string) {
  return callRpc(
    "meeting_get",
    { p_group_id: groupId, p_meeting_id: meetingId },
    meetingSchema,
  );
}
export function saveMeeting(
  groupId: string,
  input: z.infer<typeof saveMeetingSchema>,
) {
  return callRpc(
    "meeting_save",
    {
      p_group_id: groupId,
      p_request_id: input.requestId,
      p_meeting_id: input.meetingId,
      p_expected_revision: input.expectedRevision,
      p_title: input.title,
      p_date: input.date,
      p_notes: input.notes,
    },
    meetingSchema,
  );
}
export function storeActionDraft(
  groupId: string,
  meetingId: string,
  revision: number,
  generationId: string,
  items: ActionDraftItem[],
) {
  return callRpc(
    "meeting_store_draft",
    {
      p_group_id: groupId,
      p_meeting_id: meetingId,
      p_revision: revision,
      p_generation_id: generationId,
      p_items: items,
    },
    actionDraftSchema,
  );
}
export function confirmActions(
  groupId: string,
  input: z.infer<typeof confirmActionsSchema>,
) {
  return callRpc(
    "meeting_confirm_actions",
    {
      p_group_id: groupId,
      p_request_id: input.requestId,
      p_draft_id: input.draftId,
      p_source_revision: input.sourceRevision,
      p_items: input.items,
    },
    confirmResultSchema,
  );
}
