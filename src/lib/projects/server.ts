import "server-only";
import { cache } from "react";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { AppError } from "@/lib/http/errors";
import { mapGroup, mapMember, mapTask } from "./mapping";
import type { GroupContext } from "./types";
export const requireGroupContext = cache(
  async (groupId: string): Promise<GroupContext> => {
    if (!z.guid().safeParse(groupId).success)
      throw new AppError("NOT_FOUND", "Group not found.", 404);
    const supabase = await createClient();
    const { data: auth, error: authError } = await supabase.auth.getClaims();
    const userId = auth?.claims.sub;
    if (authError || !userId)
      throw new AppError("UNAUTHENTICATED", "Please sign in again.", 401);
    const [
      { data: group, error: groupError },
      { data: membership, error: memberError },
    ] = await Promise.all([
      supabase.from("groups").select("*").eq("id", groupId).maybeSingle(),
      supabase.from("group_members").select("user_id").eq("group_id", groupId),
    ]);
    if (groupError || memberError)
      throw new AppError(
        "DATABASE_UNAVAILABLE",
        "The workspace could not be loaded.",
        503,
      );
    if (!group || !membership?.some((m) => m.user_id === userId))
      throw new AppError("NOT_FOUND", "Group not found.", 404);
    const ids = membership.map((m) => m.user_id);
    const [
      { data: profiles, error: pe },
      { data: skills, error: se },
      { data: tasks, error: te },
    ] = await Promise.all([
      supabase.from("profiles").select("*").in("id", ids),
      supabase.from("member_skills").select("*").eq("group_id", groupId),
      supabase
        .from("tasks")
        .select("*, task_comments(count)")
        .eq("group_id", groupId)
        .order("created_at"),
    ]);
    if (pe || se || te)
      throw new AppError(
        "DATABASE_UNAVAILABLE",
        "The group’s data could not be loaded.",
        503,
      );
    return {
      userId,
      group: mapGroup(group),
      members: (profiles ?? []).map((p) =>
        mapMember(
          p,
          skills?.find((s) => s.user_id === p.id),
        ),
      ),
      tasks: (tasks ?? []).map((row) => ({
        ...mapTask(row),
        comments: row.task_comments[0]?.count ?? 0,
      })),
    };
  },
);
export async function listProjectGroups() {
  const client = await createClient();
  const { data, error } = await client
    .from("groups")
    .select("*")
    .order("created_at");
  if (error)
    throw new AppError(
      "DATABASE_UNAVAILABLE",
      "Your groups could not be loaded.",
      503,
    );
  return Promise.all(
    (data ?? []).map(async (row) => {
      const context = await requireGroupContext(row.id);
      return {
        ...context,
        progress: context.tasks.length
          ? Math.round(
              (context.tasks.filter((t) => t.status === "Done").length /
                context.tasks.length) *
                100,
            )
          : 0,
      };
    }),
  );
}
