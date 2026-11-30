import { z } from "zod";
// Postgres UUIDs (including local seed IDs) need not have an RFC version nibble.
export const uuidSchema = z.guid();
export const taskFieldsSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(5000),
  ownerId: uuidSchema.nullable(),
  dueDate: z.iso.date().nullable(),
  priority: z.enum(["High", "Medium", "Low"]),
  effort: z.number().min(0).max(168).nullable(),
});
export type TaskFields = z.infer<typeof taskFieldsSchema>;
