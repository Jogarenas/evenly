import { z } from "zod";
import { taskFieldsSchema, uuidSchema } from "@/lib/projects/schemas";

export const MAX_NOTES_LENGTH = 30_000;
export const MAX_ACTION_ITEMS = 30;
export const duplicateMatchSchema = z.object({
  taskId: uuidSchema,
  title: z.string(),
  status: z.enum(["To Do", "In Progress", "In Review", "Done"]),
  matchType: z.enum(["exact", "similar"]),
});
export const actionDraftItemSchema = taskFieldsSchema.extend({
  id: uuidSchema,
  sourceEvidence: z.string().min(1).max(1000),
  ownerEvidence: z.string().max(500).nullable(),
  ownerResolution: z.enum(["resolved", "unclear"]),
  duplicateMatches: z.array(duplicateMatchSchema),
});
export const actionDraftSchema = z.object({
  id: uuidSchema,
  meetingId: uuidSchema,
  sourceRevision: z.number().int().positive(),
  items: z.array(actionDraftItemSchema).max(MAX_ACTION_ITEMS),
  acceptedItemIds: z.array(uuidSchema),
});
export const meetingSchema = z.object({
  id: uuidSchema,
  groupId: uuidSchema,
  title: z.string().min(1).max(200),
  date: z.iso.date(),
  notes: z.string().max(MAX_NOTES_LENGTH),
  revision: z.number().int().positive(),
  draft: actionDraftSchema.nullable(),
});
export const meetingListSchema = z.object({ meetings: z.array(meetingSchema) });
export const saveMeetingSchema = z
  .object({
    requestId: uuidSchema,
    meetingId: uuidSchema.nullable(),
    expectedRevision: z.number().int().positive().nullable(),
    title: z.string().trim().min(1).max(200),
    date: z.iso.date(),
    notes: z.string().max(MAX_NOTES_LENGTH),
  })
  .refine(
    (value) => (value.meetingId === null) === (value.expectedRevision === null),
    {
      message: "A saved meeting needs its current revision.",
    },
  );
export const extractMeetingSchema = z.object({
  meetingId: uuidSchema,
  revision: z.number().int().positive(),
});
export const generatedActionSchema = taskFieldsSchema.extend({
  sourceEvidence: z.string().min(1).max(1000),
  ownerEvidence: z.string().max(500).nullable(),
  dueDateEvidence: z.string().max(500).nullable(),
});
export const generatedActionsSchema = z.object({
  items: z.array(generatedActionSchema).max(MAX_ACTION_ITEMS),
});
export const reviewedActionSchema = taskFieldsSchema.extend({
  id: uuidSchema,
  keepUnassigned: z.boolean(),
  duplicateAcknowledged: z.boolean(),
  acknowledgedDuplicateIds: z.array(uuidSchema).max(200),
});
export const confirmActionsSchema = z
  .object({
    requestId: uuidSchema,
    draftId: uuidSchema,
    sourceRevision: z.number().int().positive(),
    items: z.array(reviewedActionSchema).min(1).max(MAX_ACTION_ITEMS),
  })
  .refine(
    (value) =>
      new Set(value.items.map((item) => item.id)).size === value.items.length,
    {
      message: "An action can only be selected once.",
    },
  );
export const confirmResultSchema = z.object({
  taskIds: z.array(uuidSchema),
  acceptedItemIds: z.array(uuidSchema),
});
export type MeetingRecord = z.infer<typeof meetingSchema>;
export type ActionDraft = z.infer<typeof actionDraftSchema>;
export type ActionDraftItem = z.infer<typeof actionDraftItemSchema>;
export type GeneratedAction = z.infer<typeof generatedActionSchema>;
export type ReviewedAction = z.infer<typeof reviewedActionSchema>;
export type DuplicateMatch = z.infer<typeof duplicateMatchSchema>;
