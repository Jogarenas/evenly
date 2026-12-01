import "server-only";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { generateStructured } from "@/lib/ai/server";
import { requireGroupContext } from "@/lib/projects/server";
import { callRpc } from "@/lib/supabase/rpc";
import { AppError } from "@/lib/http/errors";
import {
  allocationStateSchema,
  applyInputSchema,
  availabilityInputSchema,
  mutationResultSchema,
  recommendationsSchema,
  suggestionRunSchema,
} from "./contracts";
import {
  isEligible,
  memberWorkload,
  validateRecommendations,
} from "./planning";

export async function getAllocationState(groupId: string) {
  await requireGroupContext(groupId);
  return callRpc(
    "allocation_get_state",
    { p_group_id: groupId },
    allocationStateSchema,
  );
}
export async function generateAllocationSuggestions(
  groupId: string,
  requestId: string,
) {
  const context = await requireGroupContext(groupId);
  const state = await getAllocationState(groupId);
  const eligible = state.snapshot.tasks.filter(isEligible);
  if (eligible.length === 0)
    throw new AppError(
      "NO_ELIGIBLE_TASKS",
      "There are no unassigned open tasks to suggest owners for.",
    );
  if (eligible.length > 40)
    throw new AppError(
      "TOO_MANY_TASKS",
      "There are more than 40 unassigned tasks. Assign a few first, then try again.",
    );
  if (state.snapshot.members.length === 0)
    throw new AppError("NO_MEMBERS", "This group has no available members.");
  const generated = await generateStructured({
    operation: "task-allocation",
    userId: context.userId,
    groupId,
    promptVersion: "allocation-v1",
    schemaVersion: "allocation-v1",
    input: {
      weekStart: state.snapshot.weekStart,
      weekEnd: state.snapshot.weekEnd,
      timeZone: state.snapshot.timeZone,
      snapshotHash: state.snapshotHash,
      tasks: eligible,
      members: state.snapshot.members.map((member) => ({
        ...member,
        workload: memberWorkload(member.id, state.snapshot),
      })),
    },
    system:
      "Recommend owners for existing unassigned, unfinished tasks in this group. Return at most one suggestion per task. Only use supplied task/member IDs. Consider listed skills, declared weekly availability, and cumulative known scheduled effort. Unknown availability and unknown effort are unknown, not zero. Only use reason capacity when availability is positive and the task has a known estimate. Prefer members with capacity; do not invent qualifications, scores, or hours. If no sensible match exists, omit that task. reason must be skill_fit, capacity, or shared_load. For skill_fit, skill must exactly match a skill listed by the selected member; otherwise skill must be null. Workload covers overdue work and tasks due through weekEnd; unscheduled and later work are shown separately. Your result is only a draft, never an instruction to change ownership.",
    schema: recommendationsSchema.superRefine((value, result) => {
      try {
        validateRecommendations(value.suggestions, state.snapshot);
      } catch {
        result.addIssue({
          code: "custom",
          message:
            "Suggestions must match the supplied tasks, members, skills, and capacity.",
        });
      }
    }),
  });
  const suggestions = validateRecommendations(
    generated.data.suggestions,
    state.snapshot,
  );
  const run = await callRpc(
    "allocation_save_suggestions",
    {
      p_group_id: groupId,
      p_request_id: requestId,
      p_snapshot_hash: state.snapshotHash,
      p_suggestions: suggestions,
    },
    suggestionRunSchema,
  );
  return { run, cached: generated.cached };
}
function refreshAllocation(groupId: string) {
  revalidatePath(`/groups/${groupId}/allocation`);
  revalidatePath(`/groups/${groupId}/board`);
  revalidatePath(`/groups/${groupId}`);
  revalidatePath("/dashboard");
}
export async function applyAllocation(groupId: string, value: unknown) {
  await requireGroupContext(groupId);
  const input = applyInputSchema.parse(value);
  const result = await callRpc(
    "allocation_apply",
    {
      p_group_id: groupId,
      p_request_id: input.requestId,
      p_action: input.action,
      p_task_id: input.taskId,
      p_owner_id: input.action === "change-owner" ? input.ownerId : null,
      p_run_id: input.action === "accept" ? input.runId : null,
      p_snapshot_hash: input.snapshotHash,
      p_acknowledge_warnings: input.acknowledgeWarnings,
    },
    mutationResultSchema,
  );
  refreshAllocation(groupId);
  return result;
}
export async function saveAvailability(groupId: string, value: unknown) {
  await requireGroupContext(groupId);
  const input = availabilityInputSchema.parse(value);
  const result = await callRpc(
    "allocation_save_availability",
    {
      p_group_id: groupId,
      p_request_id: input.requestId,
      p_skills: input.skills,
      p_availability_hours: input.availabilityHours,
    },
    z.object({
      userId: z.guid(),
      skills: z.array(z.string()),
      availabilityHours: z.number().nullable(),
    }),
  );
  refreshAllocation(groupId);
  return result;
}
