import "server-only";
import { z } from "zod";
import { requireGroupContext } from "@/lib/projects/server";
import { callRpc } from "@/lib/supabase/rpc";
import { AppError } from "@/lib/http/errors";
import {
  ASSIGNMENT_PROMPT_VERSION,
  ASSIGNMENT_SCHEMA_VERSION,
  ASSIGNMENT_SYSTEM,
  assignmentModelInput,
} from "./prompt";
import {
  assignmentSourceSchema,
  assignmentGenerationSchema,
  assignmentDraftSchema,
  assignmentConfirmationSchema,
  assignmentConfirmationResultSchema,
  savedMilestoneSchema,
  validateAssignmentPlan,
  type AssignmentConfirmation,
} from "./schemas";

export async function generateAssignmentDraft(groupId: string, form: FormData) {
  const context = await requireGroupContext(groupId);
  const kind = form.get("kind");
  const pdf = form.get("pdf");
  let text: string;
  let fileName: string | null = null;
  if (kind === "pdf") {
    if (!(pdf instanceof File) || !pdf.size)
      throw new AppError("INVALID_INPUT", "Choose your assignment PDF first.");
    if (String(form.get("text") ?? "").trim())
      throw new AppError(
        "INVALID_INPUT",
        "Choose either pasted text or a PDF.",
      );
    const { extractAssignmentPdf } = await import("./pdf");
    text = await extractAssignmentPdf(pdf);
    fileName = pdf.name.slice(0, 250);
  } else if (kind === "text") {
    if (pdf instanceof File && pdf.size)
      throw new AppError(
        "INVALID_INPUT",
        "Choose either pasted text or a PDF.",
      );
    text = String(form.get("text") ?? "");
  } else throw new AppError("INVALID_INPUT", "Choose pasted text or a PDF.");
  const source = assignmentSourceSchema.parse({
    title: form.get("title"),
    text,
    deadline: form.get("deadline"),
    kind,
    fileName,
  });
  if (context.group.deadline && source.deadline > context.group.deadline)
    throw new AppError(
      "INVALID_INPUT",
      "The assignment deadline must be on or before the project deadline.",
    );
  const { generateStructured } = await import("@/lib/ai/server");
  const result = await generateStructured({
    operation: "assignment-intake",
    userId: context.userId,
    groupId,
    promptVersion: ASSIGNMENT_PROMPT_VERSION,
    schemaVersion: ASSIGNMENT_SCHEMA_VERSION,
    input: assignmentModelInput(source, context),
    system: ASSIGNMENT_SYSTEM,
    schema: assignmentGenerationSchema(source, context),
  });
  const plan = validateAssignmentPlan(result.data, source, context);
  const draft = await callRpc(
    "assignment_store_draft",
    {
      p_group_id: groupId,
      p_source: source,
      p_plan: plan,
      p_prompt_version: ASSIGNMENT_PROMPT_VERSION,
      p_schema_version: ASSIGNMENT_SCHEMA_VERSION,
    },
    assignmentDraftSchema,
  );
  return { draft, cached: result.cached };
}
export async function getLatestAssignmentDraft(groupId: string) {
  await requireGroupContext(groupId);
  return callRpc(
    "assignment_latest_draft",
    { p_group_id: groupId },
    assignmentDraftSchema.nullable(),
  );
}
export async function confirmAssignment(
  groupId: string,
  input: AssignmentConfirmation,
) {
  await requireGroupContext(groupId);
  const review = assignmentConfirmationSchema.parse(input);
  const draft = await callRpc(
    "assignment_read_draft",
    { p_group_id: groupId, p_draft_id: review.draftId },
    assignmentDraftSchema.nullable(),
  );
  if (!draft)
    throw new AppError(
      "NOT_FOUND",
      "This draft is no longer available. Generate a new plan.",
      404,
    );
  if (draft.sourceRevision !== review.sourceRevision)
    throw new AppError(
      "CONFLICT",
      "The assignment changed. Generate and review the latest plan.",
      409,
    );
  return callRpc(
    "assignment_confirm",
    {
      p_group_id: groupId,
      p_request_id: review.requestId,
      p_draft_id: review.draftId,
      p_source_revision: review.sourceRevision,
      p_plan: review.plan,
    },
    assignmentConfirmationResultSchema,
  );
}
export async function getAssignmentMilestones(groupId: string) {
  await requireGroupContext(groupId);
  return callRpc(
    "assignment_list_milestones",
    { p_group_id: groupId },
    z.array(savedMilestoneSchema),
  );
}
