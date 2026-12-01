import { z } from "zod";
import { taskFieldsSchema, uuidSchema } from "@/lib/projects/schemas";
import { AppError } from "@/lib/http/errors";
import type { GroupContext } from "@/lib/projects/types";

export const MAX_SOURCE_CHARACTERS = 60_000;
export const localIdSchema = z
  .string()
  .min(1)
  .max(80)
  .regex(/^[A-Za-z0-9_-]+$/);
export const assignmentSourceSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    text: z
      .string()
      .trim()
      .min(30, "Add at least 30 characters of assignment instructions.")
      .max(MAX_SOURCE_CHARACTERS),
    deadline: z.iso.date(),
    kind: z.enum(["text", "pdf"]),
    fileName: z.string().max(250).nullable(),
  })
  .strict();
export const assignmentTaskSchema = taskFieldsSchema
  .extend({
    draftId: localIdSchema,
    milestoneId: localIdSchema.nullable(),
  })
  .strict();
export const assignmentMilestoneSchema = z
  .object({
    draftId: localIdSchema,
    title: z.string().trim().min(1).max(200),
    description: z.string().max(5000),
    date: z.iso.date(),
  })
  .strict();
export const assignmentPlanSchema = z
  .object({
    tasks: z.array(assignmentTaskSchema).max(30),
    milestones: z.array(assignmentMilestoneSchema).max(12),
    notes: z.string().max(2000),
  })
  .strict();
export const assignmentDraftSchema = z.object({
  id: uuidSchema,
  sourceRevision: z.string().regex(/^[a-f0-9]{64}$/),
  source: assignmentSourceSchema,
  plan: assignmentPlanSchema,
  createdAt: z.string(),
  confirmedAssignmentId: uuidSchema.nullable(),
});
export const assignmentConfirmationSchema = z
  .object({
    requestId: uuidSchema,
    draftId: uuidSchema,
    sourceRevision: z.string().regex(/^[a-f0-9]{64}$/),
    plan: assignmentPlanSchema,
  })
  .strict();
export const assignmentConfirmationResultSchema = z.object({
  assignmentId: uuidSchema,
  taskIds: z.array(uuidSchema),
  milestoneIds: z.array(uuidSchema),
});
export const savedMilestoneSchema = z.object({
  id: uuidSchema,
  groupId: uuidSchema,
  title: z.string(),
  description: z.string(),
  date: z.iso.date(),
  complete: z.boolean(),
});
export type AssignmentSource = z.infer<typeof assignmentSourceSchema>;
export type AssignmentPlan = z.infer<typeof assignmentPlanSchema>;
export type AssignmentDraft = z.infer<typeof assignmentDraftSchema>;
export type AssignmentConfirmation = z.infer<
  typeof assignmentConfirmationSchema
>;
export type AssignmentConfirmationResult = z.infer<
  typeof assignmentConfirmationResultSchema
>;

export function validateAssignmentPlan(
  plan: AssignmentPlan,
  source: AssignmentSource,
  context: GroupContext,
) {
  if (!plan.tasks.length && !plan.milestones.length)
    throw new AppError(
      "INVALID_INPUT",
      "Keep at least one task or milestone to review.",
    );
  if (context.group.deadline && source.deadline > context.group.deadline)
    throw new AppError(
      "INVALID_INPUT",
      "The assignment deadline must be on or before the project deadline.",
    );
  const ids = [...plan.tasks, ...plan.milestones].map((item) => item.draftId);
  if (new Set(ids).size !== ids.length)
    throw new AppError(
      "INVALID_INPUT",
      "Each reviewed item must have a unique identifier.",
    );
  const milestoneIds = new Set(plan.milestones.map((m) => m.draftId));
  for (const task of plan.tasks) {
    if (task.ownerId && !context.members.some((m) => m.id === task.ownerId))
      throw new AppError(
        "INVALID_INPUT",
        "Choose task owners from this group’s members.",
      );
    if (task.dueDate && task.dueDate > source.deadline)
      throw new AppError(
        "INVALID_INPUT",
        "Task dates must be on or before the assignment deadline.",
      );
    if (task.milestoneId && !milestoneIds.has(task.milestoneId))
      throw new AppError(
        "INVALID_INPUT",
        "A task refers to a removed milestone. Choose another milestone or none.",
      );
  }
  if (plan.milestones.some((m) => m.date > source.deadline))
    throw new AppError(
      "INVALID_INPUT",
      "Milestones must be on or before the assignment deadline.",
    );
  return plan;
}

// The wrapper validates this schema before writing either new or cached output.
export function assignmentGenerationSchema(
  source: AssignmentSource,
  context: GroupContext,
) {
  return assignmentPlanSchema.superRefine((plan, refinement) => {
    try {
      validateAssignmentPlan(plan, source, context);
    } catch (error) {
      refinement.addIssue({
        code: "custom",
        message:
          error instanceof Error
            ? error.message
            : "The generated plan needs another attempt.",
      });
    }
  });
}
