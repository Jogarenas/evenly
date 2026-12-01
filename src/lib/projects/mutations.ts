import { preferencesSchema } from "./preferences";
import "server-only";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentUser } from "@/lib/auth";
import { requireGroupContext } from "./server";
import { taskFieldsSchema } from "./schemas";
import { mapTask } from "./mapping";
import { AppError } from "@/lib/http/errors";
import { revalidatePath } from "next/cache";

export function refreshWorkspace(groupId?: string) {
  revalidatePath("/dashboard");
  revalidatePath("/groups");
  if (groupId) revalidatePath(`/groups/${groupId}`, "layout");
}
function check(error: { code?: string } | null) {
  if (error)
    throw new AppError(
      error.code === "42501" ? "FORBIDDEN" : "SAVE_FAILED",
      error.code === "42501"
        ? "You don’t have permission to change this item."
        : "Your changes could not be saved. Please try again.",
      error.code === "42501" ? 403 : 503,
    );
}
export const saveTaskSchema = taskFieldsSchema
  .extend({ status: z.enum(["To Do", "In Progress", "In Review", "Done"]) })
  .strict();
export async function saveTask(
  groupId: string,
  input: unknown,
  taskId?: string,
) {
  const context = await requireGroupContext(groupId);
  if (taskId && !context.tasks.some((t) => t.id === taskId))
    throw new AppError("NOT_FOUND", "Task not found.", 404);
  const task = saveTaskSchema.parse(input);
  if (task.ownerId && !context.members.some((m) => m.id === task.ownerId))
    throw new AppError("INVALID_INPUT", "Choose an owner from this group.");
  if (
    task.dueDate &&
    context.group.deadline &&
    task.dueDate > context.group.deadline
  )
    throw new AppError(
      "INVALID_INPUT",
      "Task dates must be on or before the project deadline.",
    );
  const row = {
    title: task.title,
    description: task.description,
    owner_id: task.ownerId,
    due_date: task.dueDate,
    priority: ({ High: "high", Medium: "medium", Low: "low" } as const)[
      task.priority
    ],
    effort_hours: task.effort,
    status: (
      {
        "To Do": "todo",
        "In Progress": "in_progress",
        "In Review": "in_review",
        Done: "done",
      } as const
    )[task.status],
  };
  const client = await createClient();
  const result = taskId
    ? await client
        .from("tasks")
        .update(row)
        .eq("id", taskId)
        .eq("group_id", groupId)
        .select("*")
        .single()
    : await client
        .from("tasks")
        .insert({
          ...row,
          group_id: groupId,
          created_by: context.userId,
          source: "manual",
        })
        .select("*")
        .single();
  check(result.error);
  if (!result.data)
    throw new AppError("SAVE_FAILED", "Task could not be saved.", 503);
  refreshWorkspace(groupId);
  return mapTask(result.data);
}
export async function taskComments(
  groupId: string,
  taskId: string,
  text?: unknown,
) {
  const context = await requireGroupContext(groupId);
  if (!context.tasks.some((t) => t.id === taskId))
    throw new AppError("NOT_FOUND", "Task not found.", 404);
  const client = await createClient();
  if (text !== undefined) {
    const body = z.string().trim().min(1).max(2000).parse(text);
    const result = await client
      .from("task_comments")
      .insert({ task_id: taskId, author_id: context.userId, body });
    check(result.error);
    refreshWorkspace(groupId);
  }
  const result = await client
    .from("task_comments")
    .select("*")
    .eq("task_id", taskId)
    .order("created_at");
  check(result.error);
  return result.data ?? [];
}
export async function createGroup(input: unknown) {
  const user = await getCurrentUser();
  const values = z
    .object({
      name: z.string().trim().min(1).max(200),
      course: z.string().trim().min(1).max(200),
      deadline: z.iso.date().nullable(),
    })
    .strict()
    .parse(input);
  const client = await createClient();
  const result = await client
    .from("groups")
    .insert({
      name: values.name,
      course: values.course,
      due_date: values.deadline,
      created_by: user.id,
      color: "blue",
      icon: "code",
      description: "A new space to work together.",
    })
    .select("id")
    .single();
  check(result.error);
  if (!result.data)
    throw new AppError("SAVE_FAILED", "Group could not be created.", 503);
  refreshWorkspace();
  return result.data;
}
export async function createInvite(groupId: string) {
  const context = await requireGroupContext(groupId);
  const client = await createClient();
  const result = await client
    .from("invites")
    .insert({ group_id: groupId, created_by: context.userId })
    .select("token,expires_at")
    .single();
  check(result.error);
  return result.data;
}
export async function joinGroup(input: unknown) {
  const user = await getCurrentUser();
  const { invite } = z
    .object({ invite: z.string().trim().min(10).max(500) })
    .strict()
    .parse(input);
  let token = invite;
  try {
    token = new URL(invite).searchParams.get("invite") ?? invite;
  } catch {}
  if (!/^[a-f0-9]{36}$/.test(token))
    throw new AppError("INVALID_INPUT", "Paste a valid invite link or code.");
  const admin = createAdminClient();
  const result = await admin
    .from("invites")
    .select("group_id,expires_at,revoked")
    .eq("token", token)
    .maybeSingle();
  check(result.error);
  if (
    !result.data ||
    result.data.revoked ||
    new Date(result.data.expires_at).getTime() <= Date.now()
  )
    throw new AppError(
      "INVALID_INVITE",
      "That invite is invalid or has expired.",
      404,
    );
  const member = await admin
    .from("group_members")
    .upsert(
      { group_id: result.data.group_id, user_id: user.id, role: "member" },
      { onConflict: "group_id,user_id", ignoreDuplicates: true },
    );
  check(member.error);
  refreshWorkspace();
  return { id: result.data.group_id };
}
export function currentWeekStart() {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const date = new Date(`${today}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return date.toISOString().slice(0, 10);
}
export async function saveCheckIn(groupId: string, input: unknown) {
  const context = await requireGroupContext(groupId);
  const values = z
    .object({
      completed: z.string().trim().min(1).max(10000),
      next: z.string().trim().min(1).max(10000),
      blockers: z.string().trim().max(10000),
    })
    .strict()
    .parse(input);
  const client = await createClient();
  const result = await client
    .from("check_ins")
    .upsert(
      {
        group_id: groupId,
        user_id: context.userId,
        week_start: currentWeekStart(),
        done: values.completed,
        next: values.next,
        blocked: values.blockers,
      },
      { onConflict: "group_id,user_id,week_start" },
    )
    .select("id")
    .single();
  check(result.error);
  refreshWorkspace(groupId);
  return result.data;
}
export async function saveProfile(input: unknown) {
  const user = await getCurrentUser();
  const values = z
    .object({
      name: z.string().trim().min(1).max(100),
      preferences: preferencesSchema,
    })
    .strict()
    .parse(input);
  const client = await createClient();
  const result = await client
    .from("profiles")
    .update({ display_name: values.name })
    .eq("id", user.id);
  check(result.error);
  const auth = await client.auth.updateUser({
    data: { account_preferences: values.preferences },
  });
  if (auth.error)
    throw new AppError(
      "SAVE_FAILED",
      "Your name was saved, but preferences could not be updated. Please try again.",
      503,
    );
  revalidatePath("/", "layout");
  return { saved: true };
}
