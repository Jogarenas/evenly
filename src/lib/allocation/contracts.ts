import { z } from "zod";
import { uuidSchema } from "@/lib/projects/schemas";

export const snapshotTaskSchema = z.object({
  id: uuidSchema,
  title: z.string(),
  description: z.string(),
  status: z.enum(["To Do", "In Progress", "In Review", "Done"]),
  ownerId: uuidSchema.nullable(),
  dueDate: z.iso.date().nullable(),
  effort: z.number().nonnegative().nullable(),
  updatedAt: z.string(),
});
export const snapshotMemberSchema = z.object({
  id: uuidSchema,
  skills: z.array(z.string()),
  availabilityHours: z.number().int().min(0).max(168).nullable(),
  skillsUpdatedAt: z.string().nullable(),
});
export const allocationSnapshotSchema = z.object({
  weekStart: z.iso.date(),
  weekEnd: z.iso.date(),
  timeZone: z.literal("America/New_York"),
  members: z.array(snapshotMemberSchema),
  tasks: z.array(snapshotTaskSchema),
});
export const recommendationSchema = z.object({
  taskId: uuidSchema,
  memberId: uuidSchema,
  reason: z.enum(["skill_fit", "capacity", "shared_load"]),
  skill: z.string().max(60).nullable(),
});
export const recommendationsSchema = z.object({
  suggestions: z.array(recommendationSchema).max(40),
});
export const suggestionRunSchema = z.object({
  id: uuidSchema,
  snapshotHash: z.string().regex(/^[a-f0-9]{64}$/),
  suggestions: z.array(recommendationSchema).max(40),
  expiresAt: z.string(),
});
export const allocationStateSchema = z.object({
  snapshotHash: z.string().regex(/^[a-f0-9]{64}$/),
  snapshot: allocationSnapshotSchema,
  run: suggestionRunSchema.nullable(),
});
export const generateInputSchema = z.object({ requestId: uuidSchema }).strict();
export const availabilityInputSchema = z
  .object({
    requestId: uuidSchema,
    availabilityHours: z.number().int().min(0).max(168).nullable(),
    skills: z
      .array(z.string().trim().min(1).max(60))
      .max(12)
      .transform((values) => [...new Set(values)]),
  })
  .strict();
const applyBase = {
  requestId: uuidSchema,
  taskId: uuidSchema,
  snapshotHash: z.string().regex(/^[a-f0-9]{64}$/),
  acknowledgeWarnings: z.boolean(),
};
export const applyInputSchema = z.discriminatedUnion("action", [
  z
    .object({ ...applyBase, action: z.literal("accept"), runId: uuidSchema })
    .strict(),
  z.object({ ...applyBase, action: z.literal("claim") }).strict(),
  z
    .object({
      ...applyBase,
      action: z.literal("change-owner"),
      ownerId: uuidSchema.nullable(),
    })
    .strict(),
]);
export const mutationResultSchema = z.object({
  taskId: uuidSchema,
  ownerId: uuidSchema.nullable(),
  updatedAt: z.string(),
});
export type AllocationSnapshot = z.infer<typeof allocationSnapshotSchema>;
export type AllocationTask = z.infer<typeof snapshotTaskSchema>;
export type AllocationMember = z.infer<typeof snapshotMemberSchema>;
export type AllocationState = z.infer<typeof allocationStateSchema>;
export type Recommendation = z.infer<typeof recommendationSchema>;
export type SuggestionRun = z.infer<typeof suggestionRunSchema>;
export type ApplyInput = z.infer<typeof applyInputSchema>;
